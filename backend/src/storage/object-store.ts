import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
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

export function createObjectStore(): ObjectStore {
  return process.env.STORAGE_DRIVER === 'memory'
    ? new MemoryObjectStore()
    : new S3ObjectStore();
}
