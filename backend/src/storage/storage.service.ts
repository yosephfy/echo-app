import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import sharp = require('sharp');
import { RULES } from '../common/rules';
import { PrismaService } from '../prisma/prisma.service';
import { createObjectStore, ObjectStore } from './object-store';

export type MediaKindName = 'post' | 'chat';

const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
const MAX_BYTES: Record<MediaKindName, number> = {
  post: 12 * 1024 * 1024,
  chat: 10 * 1024 * 1024,
};
const UPLOAD_LIFE_MS = 60 * 60 * 1000;
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const POST_KEY_RE = new RegExp(`^users/(${UUID})/post/(${UUID})$`);
const CHAT_KEY_RE = new RegExp(
  `^users/(${UUID})/chat/(${UUID})/(${UUID}\\.(?:jpg|png|webp))$`,
);

@Injectable()
export class StorageService implements OnModuleInit, OnModuleDestroy {
  readonly store: ObjectStore = createObjectStore();
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.cleanupExpired().catch(() => undefined), 60 * 60 * 1000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async assertMember(userId: string, conversationId: string) {
    const m = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
    });
    if (!m) throw new ForbiddenException('Not a conversation participant');
  }

  async createUploadIntent(
    userId: string,
    kind: MediaKindName,
    contentType: string,
    sizeBytes: number,
    conversationId?: string,
  ) {
    if (!Object.hasOwn(IMAGE_TYPES, contentType)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are supported');
    }
    if (!Number.isInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > MAX_BYTES[kind]) {
      throw new BadRequestException('Image exceeds the allowed size');
    }
    const ext = IMAGE_TYPES[contentType as keyof typeof IMAGE_TYPES];
    let key: string;
    let objectKey: string;
    if (kind === 'post') {
      key = `users/${userId}/post/${randomUUID()}`;
      objectKey = `${key}/original`;
    } else {
      if (!conversationId) throw new BadRequestException('conversationId is required');
      await this.assertMember(userId, conversationId);
      key = `users/${userId}/chat/${conversationId}/${randomUUID()}.${ext}`;
      objectKey = key;
    }
    await this.prisma.upload.create({
      data: {
        ownerId: userId,
        key,
        kind: kind === 'post' ? 'POST' : 'CHAT',
        sizeBytes,
        expiresAt: new Date(Date.now() + UPLOAD_LIFE_MS),
      },
    });
    const grant = await this.store.signedPut(objectKey, contentType, sizeBytes, 300);
    return { key, uploadUrl: grant.url, headers: grant.headers };
  }

  private sniff(bytes: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
    if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
    if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
  }

  /** Finishes an upload: validates it and, for post photos, re-encodes it. */
  async completeUpload(userId: string, key: string) {
    const upload = await this.prisma.upload.findUnique({ where: { key } });
    if (!upload || upload.ownerId !== userId) {
      throw new ForbiddenException('Media does not belong to this user');
    }
    if (upload.kind === 'CHAT') {
      const m = CHAT_KEY_RE.exec(key);
      if (!m) throw new BadRequestException('Invalid media key');
      await this.assertMember(userId, m[2]);
      const head = await this.store.head(key);
      if (!head) throw new NotFoundException('Uploaded media not found');
      if (head.size < 1 || head.size > MAX_BYTES.chat) throw new BadRequestException('Uploaded media is invalid');
      const obj = await this.store.get(key);
      if (!obj || !this.sniff(obj.body)) throw new BadRequestException('Uploaded file is not a valid image');
      await this.prisma.upload.update({ where: { id: upload.id }, data: { ready: true } });
      return { key, mediaUrl: this.chatUrl(key) };
    }
    if (!POST_KEY_RE.test(key)) throw new BadRequestException('Invalid media key');
    if (upload.ready) return this.describePhoto(upload);
    const original = await this.store.get(`${key}/original`);
    if (!original) throw new NotFoundException('Uploaded media not found');
    if (original.body.length > upload.sizeBytes || original.body.length > MAX_BYTES.post) {
      await this.store.deletePrefix(`${key}/`);
      throw new BadRequestException('Uploaded media is invalid');
    }
    if (!this.sniff(original.body)) {
      await this.store.deletePrefix(`${key}/`);
      throw new BadRequestException('Uploaded file is not a valid image');
    }
    let meta: sharp.Metadata;
    try {
      meta = await sharp(original.body, { limitInputPixels: 50_000_000 }).metadata();
    } catch {
      await this.store.deletePrefix(`${key}/`);
      throw new BadRequestException('Uploaded file is not a valid image');
    }
    // rotate() applies the EXIF orientation; re-encoding drops all metadata.
    const feed = await sharp(original.body).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer({ resolveWithObject: true });
    const thumb = await sharp(original.body).rotate().resize({ width: 400, height: 400, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 75 }).toBuffer();
    const px = await sharp(original.body).rotate().resize(1, 1).raw().toBuffer();
    const placeholder = '#' + [px[0], px[1], px[2]].map((n) => n.toString(16).padStart(2, '0')).join('');
    await this.store.put(`${key}/feed.jpg`, feed.data, 'image/jpeg');
    await this.store.put(`${key}/thumb.jpg`, thumb, 'image/jpeg');
    await this.store.deleteKeys([`${key}/original`]);
    const updated = await this.prisma.upload.update({
      where: { id: upload.id },
      data: { ready: true, width: feed.info.width, height: feed.info.height, placeholder },
    });
    void meta;
    return this.describePhoto(updated);
  }

  private async describePhoto(u: { key: string; width: number | null; height: number | null; placeholder: string | null }) {
    return {
      key: u.key,
      width: u.width,
      height: u.height,
      placeholder: u.placeholder,
      ...(await this.photoUrls(u.key)),
    };
  }

  async photoUrls(key: string) {
    return {
      url: await this.store.signedGet(`${key}/feed.jpg`, 900),
      thumbUrl: await this.store.signedGet(`${key}/thumb.jpg`, 900),
    };
  }

  /** Marks the given post photo keys as used. Returns the rows in order. */
  async claimPostPhotos(userId: string, keys: string[], tx: Pick<PrismaService, 'upload'>) {
    if (new Set(keys).size !== keys.length) throw new BadRequestException('Each photo can be used once');
    const rows = await tx.upload.findMany({ where: { key: { in: keys }, ownerId: userId, kind: 'POST' } });
    const byKey = new Map(rows.map((r) => [r.key, r]));
    return keys.map((k) => {
      const r = byKey.get(k);
      if (!r || !r.ready || r.attached || r.expiresAt.getTime() < Date.now() || !r.width || !r.height) {
        throw new BadRequestException('A photo is missing or was not finished uploading');
      }
      return r;
    });
  }

  markAttached(keys: string[], tx: Pick<PrismaService, 'upload'>) {
    return tx.upload.updateMany({ where: { key: { in: keys } }, data: { attached: true } });
  }

  async deletePostPhotos(keys: string[]) {
    const objects = keys.flatMap((k) => [`${k}/feed.jpg`, `${k}/thumb.jpg`, `${k}/original`]);
    if (objects.length) await this.store.deleteKeys(objects);
    await this.prisma.upload.deleteMany({ where: { key: { in: keys } } });
  }

  chatUrl(key: string) {
    const m = CHAT_KEY_RE.exec(key);
    if (!m) throw new BadRequestException('Invalid media key');
    return `/storage/chat/${m[1]}/${m[2]}/${m[3]}`;
  }

  async assertChatAttachment(userId: string, conversationId: string, key: string) {
    const m = CHAT_KEY_RE.exec(key);
    if (!m || m[1] !== userId || m[2] !== conversationId) {
      throw new ForbiddenException('Chat image does not belong to this sender and conversation');
    }
    await this.assertMember(userId, conversationId);
    const upload = await this.prisma.upload.findUnique({ where: { key } });
    if (!upload || upload.ownerId !== userId || !upload.ready) {
      throw new BadRequestException('Chat image is missing or was not finished uploading');
    }
    await this.prisma.upload.update({ where: { id: upload.id }, data: { attached: true } });
  }

  async getChatStream(viewerId: string, ownerId: string, conversationId: string, file: string) {
    await this.assertMember(viewerId, conversationId);
    const key = `users/${ownerId}/chat/${conversationId}/${file}`;
    if (!CHAT_KEY_RE.test(key)) throw new BadRequestException('Invalid chat path');
    const obj = await this.store.stream(key);
    if (!obj) throw new NotFoundException('Chat image not found');
    return obj as { body: Readable; contentType: string };
  }

  async deleteUserObjects(userId: string) {
    await this.store.deletePrefix(`users/${userId}/`);
  }

  /** Removes uploads that were never attached to a post or message. */
  async cleanupExpired() {
    const stale = await this.prisma.upload.findMany({
      where: { attached: false, expiresAt: { lt: new Date() } },
      take: 500,
    });
    if (!stale.length) return 0;
    for (const u of stale) {
      await this.store.deletePrefix(u.kind === 'POST' ? `${u.key}/` : u.key);
    }
    await this.prisma.upload.deleteMany({ where: { id: { in: stale.map((u) => u.id) } } });
    return stale.length;
  }

  get photoLimit() {
    return RULES.post.photosMax;
  }
}
