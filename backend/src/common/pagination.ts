import { BadRequestException } from '@nestjs/common';

export function boundedInteger(
  value: unknown,
  fallback: number,
  max: number,
): number {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new BadRequestException('Pagination values must be positive integers');
  }
  return Math.min(parsed, max);
}
