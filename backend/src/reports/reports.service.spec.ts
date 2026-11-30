import { ConflictException, NotFoundException } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { SecretStatus } from '../secrets/secret.entity';

describe('ReportsService', () => {
  const reportRepo = {
    findOne: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => ({ ...value, id: 'report-id', createdAt: new Date() })),
  };
  const secretsRepo = { findOne: jest.fn() };
  const service = new ReportsService(reportRepo as any, secretsRepo as any);

  beforeEach(() => jest.clearAllMocks());

  it('stores a report without changing the post', async () => {
    secretsRepo.findOne.mockResolvedValue({ id: 'post-id', status: SecretStatus.PUBLISHED, userId: 'author-id' });
    reportRepo.findOne.mockResolvedValue(null);
    const result = await service.report('user-id', 'post-id', 'abuse');
    expect(result).toEqual(expect.objectContaining({ id: 'report-id', secretId: 'post-id' }));
    expect(reportRepo.save).toHaveBeenCalledWith({ userId: 'user-id', secretId: 'post-id', reason: 'abuse' });
    expect(secretsRepo.findOne).toHaveBeenCalledWith({ where: { id: 'post-id', status: SecretStatus.PUBLISHED } });
  });

  it('rejects unavailable posts and duplicate reports', async () => {
    secretsRepo.findOne.mockResolvedValueOnce(null);
    await expect(service.report('user-id', 'post-id')).rejects.toBeInstanceOf(NotFoundException);
    secretsRepo.findOne.mockResolvedValueOnce({ id: 'post-id' });
    reportRepo.findOne.mockResolvedValueOnce({ id: 'existing' });
    await expect(service.report('user-id', 'post-id')).rejects.toBeInstanceOf(ConflictException);
    expect(reportRepo.save).not.toHaveBeenCalled();
  });
});
