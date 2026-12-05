import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import * as path from 'node:path';
import { Readable } from 'node:stream';

export interface ObjectStore {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: Buffer; contentType: string } | null>;
  head(key: string): Promise<{ size: number; contentType: string } | null>;
  stream(key: string): Promise<{ body: Readable; contentType: string } | null>;
  deleteKeys(keys: string[]): Promise<void>;
  deletePrefix(prefix: string): Promise<void>;
  signedGet(key: string, ttlSeconds: number): Promise<string>;
  signedPut(
    key: string,
    contentType: string,
    sizeBytes: number,
    ttlSeconds: number,
  ): Promise<{ url: string; headers: Record<string, string> }>;
}

export class S3ObjectStore implements ObjectStore {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor() {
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

  async put(key: string, body: Buffer, contentType: string) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }),
    );
  }

  async get(key: string) {
    try {
      const o = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return {
        body: Buffer.from(await o.Body!.transformToByteArray()),
        contentType: o.ContentType ?? 'application/octet-stream',
      };
    } catch {
      return null;
    }
  }

  async head(key: string) {
    try {
      const o = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return { size: o.ContentLength ?? 0, contentType: o.ContentType ?? '' };
    } catch {
      return null;
    }
  }

  async stream(key: string) {
    try {
      const o = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!(o.Body instanceof Readable)) return null;
      return { body: o.Body, contentType: o.ContentType ?? 'application/octet-stream' };
    } catch {
      return null;
    }
  }

  async deleteKeys(keys: string[]) {
    for (let i = 0; i < keys.length; i += 1000) {
      const res = await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.bucket,
          Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })) },
        }),
      );
      if (res.Errors?.length) throw new Error('Could not delete all media');
    }
  }

  async deletePrefix(prefix: string) {
    let token: string | undefined;
    do {
      const page = await this.client.send(
        new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }),
      );
      const keys = (page.Contents ?? []).flatMap((i) => (i.Key ? [i.Key] : []));
      if (keys.length) await this.deleteKeys(keys);
      token = page.NextContinuationToken;
    } while (token);
  }

  signedGet(key: string, ttlSeconds: number) {
    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: ttlSeconds,
    });
  }

  async signedPut(key: string, contentType: string, sizeBytes: number, ttlSeconds: number) {
    // ContentLength is part of the signature, so a client cannot upload more
    // bytes than the grant was issued for.
    const url = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: sizeBytes,
      }),
      { expiresIn: ttlSeconds },
    );
    return { url, headers: { 'Content-Type': contentType } };
  }
}

/** Used by tests (STORAGE_DRIVER=memory). Nothing leaves the process. */
export class MemoryObjectStore implements ObjectStore {
  readonly objects = new Map<string, { body: Buffer; contentType: string }>();

  async put(key: string, body: Buffer, contentType: string) {
    this.objects.set(key, { body, contentType });
  }
  async get(key: string) {
    return this.objects.get(key) ?? null;
  }
  async head(key: string) {
    const o = this.objects.get(key);
    return o ? { size: o.body.length, contentType: o.contentType } : null;
  }
  async stream(key: string) {
    const o = this.objects.get(key);
    return o ? { body: Readable.from(o.body), contentType: o.contentType } : null;
  }
  async deleteKeys(keys: string[]) {
    keys.forEach((k) => this.objects.delete(k));
  }
  async deletePrefix(prefix: string) {
    for (const k of [...this.objects.keys()]) if (k.startsWith(prefix)) this.objects.delete(k);
  }
  async signedGet(key: string) {
    return `memory://${key}`;
  }
  async signedPut(key: string, contentType: string) {
    return { url: `memory://${key}`, headers: { 'Content-Type': contentType } };
  }
}

/**
 * Local development only (STORAGE_DRIVER=disk): files live under STORAGE_DIR, and the
 * "signed" links point at this backend's own /storage/local route, signed with JWT_SECRET
 * so the phone can upload and load photos the way it does with a bucket.
 */
export class DiskObjectStore implements ObjectStore {
  readonly root = path.resolve(process.env.STORAGE_DIR || path.join(process.cwd(), '.local-storage'));
  private readonly base = (process.env.LOCAL_STORAGE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
  private readonly secret = process.env.JWT_SECRET || 'local-storage';

  file(key: string) {
    const f = path.resolve(this.root, key);
    if (!f.startsWith(this.root + path.sep)) throw new Error('Bad media key');
    return f;
  }
  private meta(key: string) {
    return `${this.file(key)}.type`;
  }
  async put(key: string, body: Buffer, contentType: string) {
    await mkdir(path.dirname(this.file(key)), { recursive: true });
    await writeFile(this.file(key), body);
    await writeFile(this.meta(key), contentType);
  }
  async get(key: string) {
    try {
      return { body: await readFile(this.file(key)), contentType: await this.type(key) };
    } catch {
      return null;
    }
  }
  async head(key: string) {
    try {
      return { size: (await stat(this.file(key))).size, contentType: await this.type(key) };
    } catch {
      return null;
    }
  }
  async stream(key: string) {
    const h = await this.head(key);
    return h ? { body: createReadStream(this.file(key)) as Readable, contentType: h.contentType } : null;
  }
  async deleteKeys(keys: string[]) {
    for (const k of keys) await rm(this.file(k), { force: true }).then(() => rm(this.meta(k), { force: true }));
  }
  async deletePrefix(prefix: string) {
    // Keys are paths: a prefix ending in "/" is a folder; one without is a single file.
    const target = this.file(prefix.replace(/\/$/, ''));
    await rm(target, { recursive: true, force: true });
    await rm(`${target}.type`, { force: true });
  }
  private async type(key: string) {
    return readFile(this.meta(key), 'utf8').catch(() => 'application/octet-stream');
  }

  /** Signs "method key expiry size" so a link only works for what it was issued for. */
  sign(method: 'GET' | 'PUT', key: string, exp: number, size = 0) {
    return createHmac('sha256', this.secret).update(`${method} ${key} ${exp} ${size}`).digest('hex');
  }
  verify(method: 'GET' | 'PUT', key: string, exp: number, size: number, sig: string) {
    if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
    const want = Buffer.from(this.sign(method, key, exp, size));
    const got = Buffer.from(String(sig));
    return want.length === got.length && timingSafeEqual(want, got);
  }
  private link(method: 'GET' | 'PUT', key: string, ttlSeconds: number, size = 0) {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const q = `exp=${exp}${size ? `&size=${size}` : ''}&sig=${this.sign(method, key, exp, size)}`;
    return `${this.base}/storage/local/${key.split('/').map(encodeURIComponent).join('/')}?${q}`;
  }
  async signedGet(key: string, ttlSeconds: number) {
    return this.link('GET', key, ttlSeconds);
  }
  async signedPut(key: string, contentType: string, sizeBytes: number, ttlSeconds: number) {
    return { url: this.link('PUT', key, ttlSeconds, sizeBytes), headers: { 'Content-Type': contentType } };
  }
}

export function createObjectStore(): ObjectStore {
  const driver = process.env.STORAGE_DRIVER;
  if (driver === 'memory') return new MemoryObjectStore();
  if (driver === 'disk') {
    // Like a missing bucket, a disk store on a server would lose every photo on the next deploy.
    if (process.env.NODE_ENV === 'production') throw new Error('STORAGE_DRIVER=disk is for local development only');
    return new DiskObjectStore();
  }
  return new S3ObjectStore();
}
