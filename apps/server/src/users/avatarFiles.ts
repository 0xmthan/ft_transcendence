import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AvatarType } from '@ft/shared';

export const AVATAR_DIR = fileURLToPath(new URL('../../uploads/avatars', import.meta.url));

//every upload gets a new random name
export async function saveAvatarFile(bytes: Buffer, type: AvatarType): Promise<string> {
  const name = `${randomUUID()}.${type}`;
  await mkdir(AVATAR_DIR, { recursive: true });
  await writeFile(path.join(AVATAR_DIR, name), bytes);
  return name;
}

export async function deleteAvatarFile(name: string): Promise<void> {
  try {
    await rm(path.join(AVATAR_DIR, name), { force: true });
  } catch (error) {
    console.error('could not delete avatar file:', error);
  }
}
