export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // nginx.conf has the same limit

export type AvatarType = 'png' | 'jpg' | 'webp';

export function avatarTypeOf(bytes: Uint8Array): AvatarType | null {
  const has = (text: string, at: number) => [...text].every((char, i) => bytes[at + i] === char.charCodeAt(0));
  if (has('\x89PNG\r\n\x1a\n', 0)) return 'png';
  if (has('\xff\xd8\xff', 0)) return 'jpg';
  if (has('RIFF', 0) && has('WEBP', 8)) return 'webp';
  return null;
}
