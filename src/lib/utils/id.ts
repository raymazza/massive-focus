import { nanoid } from 'nanoid';

export function generateId(length = 12): string {
  return nanoid(length);
}

export function generateAvatarSeed(): string {
  return nanoid(8);
}
