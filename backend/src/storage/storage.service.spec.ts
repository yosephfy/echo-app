import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DeleteObjectsCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { StorageService } from './storage.service';

describe('StorageService authorization', () => {
  let storage: StorageService;
  const participants = { findOne: jest.fn() };
  const prior = { ...process.env };

  beforeAll(() => {
    Object.assign(process.env, {
      S3_BUCKET: 'audit', S3_ENDPOINT: 'http://127.0.0.1:9000',
      S3_REGION: 'us-east-1', S3_ACCESS_KEY_ID: 'audit', S3_SECRET_ACCESS_KEY: 'audit',
    });
    storage = new StorageService(participants as any);
  });
  afterAll(() => { process.env = prior; });
  beforeEach(() => jest.clearAllMocks());

  it('rejects unsupported MIME types and oversized uploads before signing', async () => {
    await expect(storage.createUploadIntent('owner', 'avatar', 'text/html', 100))
      .rejects.toBeInstanceOf(BadRequestException);
    await expect(storage.createUploadIntent('owner', 'avatar', 'image/jpeg', 6 * 1024 * 1024))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects chat uploads for non-participants', async () => {
    participants.findOne.mockResolvedValue(null);
    await expect(storage.createUploadIntent('owner', 'chat', 'image/jpeg', 100, 'conversation'))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects foreign avatar object keys before contacting S3', async () => {
    const key = 'users/00000000-0000-4000-8000-000000000001/avatar/00000000-0000-4000-8000-000000000002.jpg';
    await expect(storage.assertAvatarObject('00000000-0000-4000-8000-000000000003', key))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not complete account media deletion when S3 reports a per-object failure', async () => {
    const send = jest.fn().mockImplementation((command) => {
      if (command instanceof ListObjectsV2Command) {
        return { Contents: [{ Key: 'users/owner/avatar/image.png' }] };
      }
      if (command instanceof DeleteObjectsCommand) {
        return { Errors: [{ Key: 'users/owner/avatar/image.png', Code: 'AccessDenied' }] };
      }
      throw new Error('Unexpected S3 command');
    });
    (storage as any).client.send = send;

    await expect(storage.deleteUserObjects('owner'))
      .rejects.toThrow('Could not delete all account media');
    expect(send).toHaveBeenCalledTimes(2);
  });
});
