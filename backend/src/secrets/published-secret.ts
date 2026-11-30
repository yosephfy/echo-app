import { NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Secret, SecretStatus } from './secret.entity';

export async function assertPublishedSecret(manager: EntityManager, secretId: string): Promise<void> {
  const visible = await manager.getRepository(Secret).exist({
    where: { id: secretId, status: SecretStatus.PUBLISHED },
  });
  if (!visible) throw new NotFoundException('Secret not found');
}
