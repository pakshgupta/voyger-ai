import { NotFoundException } from '@nestjs/common';

export function ensureFound<T>(
  entity: T | null | undefined,
  resource: string,
): T {
  if (!entity) {
    throw new NotFoundException(`${resource} not found.`);
  }

  return entity;
}
