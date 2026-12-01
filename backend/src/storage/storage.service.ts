import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DeleteObjectsCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { Readable } from 'node:stream';
import { ConversationParticipant } from '../chat/conversation-participant.entity';

export type MediaKind = 'avatar' | 'chat';

const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
} as const;
const MAX_BYTES: Record<MediaKind, number> = {
  avatar: 5 * 1024 * 1024,
  chat: 10 * 1024 * 1024,
};
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const KEY_RE = new RegExp(
  `^users/(${UUID})/(avatar|chat/(${UUID}))/(${UUID}\\.(?:jpg|png|webp))$`,
);

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(
    @InjectRepository(ConversationParticipant)
    private readonly participants: Repository<ConversationParticipant>,
  ) {
    const bucket = process.env.S3_BUCKET;
    const endpoint = process.env.S3_ENDPOINT;
    const region = process.env.S3_REGION;
    const accessKeyId = process.env.S3_ACCESS_KEY_ID;
    const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
      throw new Error('S3 bucket configuration is incomplete');
    }
    this.bucket = bucket;
    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: ['localhost', '127.0.0.1'].includes(new URL(endpoint).hostname),
    });
  }

  private parseKey(key: string): {
    ownerId: string;
    kind: MediaKind;
    conversationId?: string;
    file: string;
  } {
    const match = KEY_RE.exec(key);
    if (!match) throw new BadRequestException('Invalid media key');
    return {
      ownerId: match[1],
      kind: match[2] === 'avatar' ? 'avatar' : 'chat',
      conversationId: match[3],
      file: match[4],
    };
  }

  async assertConversationMember(userId: string, conversationId: string) {
    const member = await this.participants.findOne({
      where: { userId, conversationId },
    });
    if (!member) throw new ForbiddenException('Not a conversation participant');
  }

  private async assertObject(key: string, kind: MediaKind) {
    let object;
    try {
      object = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch {
      throw new NotFoundException('Uploaded media not found');
    }
    if (
      !object.ContentLength ||
      object.ContentLength > MAX_BYTES[kind] ||
      !Object.hasOwn(IMAGE_TYPES, object.ContentType ?? '')
    ) {
      throw new BadRequestException('Uploaded media is invalid');
    }
    const sample = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: 'bytes=0-15' }),
    );
    const bytes = Buffer.from(await sample.Body!.transformToByteArray());
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    const valid = object.ContentType === 'image/jpeg' ? jpeg
      : object.ContentType === 'image/png' ? png : webp;
    if (!valid) throw new BadRequestException('Uploaded file is not a valid image');
  }

  async createUploadIntent(
    userId: string,
    kind: MediaKind,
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
    if (kind === 'chat') {
      if (!conversationId) throw new BadRequestException('conversationId is required');
      await this.assertConversationMember(userId, conversationId);
    }
    const ext = IMAGE_TYPES[contentType as keyof typeof IMAGE_TYPES];
    const key =
      kind === 'avatar'
        ? `users/${userId}/avatar/${randomUUID()}.${ext}`
        : `users/${userId}/chat/${conversationId}/${randomUUID()}.${ext}`;
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 300 },
    );
    return { key, uploadUrl, headers: { 'Content-Type': contentType } };
  }

  async assertAvatarObject(userId: string, key: string): Promise<void> {
    const parsed = this.parseKey(key);
    if (parsed.kind !== 'avatar' || parsed.ownerId !== userId) {
      throw new ForbiddenException('Avatar does not belong to this user');
    }
    await this.assertObject(key, 'avatar');
  }

  async assertChatObject(
    userId: string,
    conversationId: string,
    key: string,
  ): Promise<void> {
    const parsed = this.parseKey(key);
    if (
      parsed.kind !== 'chat' ||
      parsed.ownerId !== userId ||
      parsed.conversationId !== conversationId
    ) {
      throw new ForbiddenException('Chat image does not belong to this sender and conversation');
    }
    await this.assertConversationMember(userId, conversationId);
    await this.assertObject(key, 'chat');
  }

  async completeUpload(userId: string, key: string) {
    const parsed = this.parseKey(key);
    if (parsed.ownerId !== userId) throw new ForbiddenException('Media does not belong to this user');
    if (parsed.kind === 'avatar') await this.assertAvatarObject(userId, key);
    else await this.assertChatObject(userId, parsed.conversationId!, key);
    return { key, mediaUrl: this.mediaUrl(key) };
  }

  mediaUrl(key: string): string {
    const parsed = this.parseKey(key);
    return parsed.kind === 'avatar'
      ? `/storage/avatar/${parsed.ownerId}/${parsed.file}`
      : `/storage/chat/${parsed.ownerId}/${parsed.conversationId}/${parsed.file}`;
  }

  async getAvatarUrl(ownerId: string, file: string): Promise<string> {
    const key = `users/${ownerId}/avatar/${file}`;
    if (this.parseKey(key).kind !== 'avatar') throw new BadRequestException('Invalid avatar path');
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: 60 },
    );
  }

  async getChatStream(
    viewerId: string,
    ownerId: string,
    conversationId: string,
    file: string,
  ): Promise<{ body: Readable; contentType: string }> {
    await this.assertConversationMember(viewerId, conversationId);
    const key = `users/${ownerId}/chat/${conversationId}/${file}`;
    if (this.parseKey(key).kind !== 'chat') throw new BadRequestException('Invalid chat path');
    try {
      const object = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!(object.Body instanceof Readable)) throw new Error('Invalid object stream');
      return { body: object.Body, contentType: object.ContentType ?? 'application/octet-stream' };
    } catch {
      throw new NotFoundException('Chat image not found');
    }
  }

  async deleteUserObjects(userId: string): Promise<void> {
    let continuationToken: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.bucket,
          Prefix: `users/${userId}/`,
          ContinuationToken: continuationToken,
        }),
      );
      const objects = (page.Contents ?? []).flatMap((item) =>
        item.Key ? [{ Key: item.Key }] : [],
      );
      if (objects.length) {
        const deleted = await this.client.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: { Objects: objects },
          }),
        );
        if (deleted.Errors?.length) {
          throw new Error('Could not delete all account media');
        }
      }
      continuationToken = page.NextContinuationToken;
    } while (continuationToken);
  }

  async deleteAvatarObject(userId: string, key?: string | null): Promise<void> {
    if (!key?.startsWith(`users/${userId}/avatar/`)) return;
    const parsed = this.parseKey(key);
    if (parsed.kind !== 'avatar' || parsed.ownerId !== userId) return;
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
