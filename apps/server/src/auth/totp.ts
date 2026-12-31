import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';

export const TOTP_PERIOD_SECONDS = 30;
export const TOTP_DIGITS = 6;
export const TOTP_WINDOW = 1;
export const TOTP_ISSUER = 'Will Freeze Together';
export const RECOVERY_CODE_COUNT = 8;

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
// omit visually confusing characters (0, 1, I, O) so backup codes are easy to transcribe
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RECOVERY_SEGMENT_LENGTH = 4;
const SECRET_ENCRYPTION_VERSION = 'v1';

let cachedEncryptionKey: Buffer | null = null;
let cachedRecoveryKey: Buffer | null = null;
let cachedRawSecret: string | null = null;

function readMasterSecret(): string {
  const rawSecret = process.env.JWT_SECRET;
  if (rawSecret === undefined || rawSecret.length < 32) {
    throw new Error('JWT_SECRET must be set and at least 32 characters long');
  }
  return rawSecret;
}

function getDerivedKeys(): { encryptionKey: Buffer; recoveryKey: Buffer } {
  const rawSecret = readMasterSecret();
  if (cachedRawSecret !== rawSecret || cachedEncryptionKey === null || cachedRecoveryKey === null) {
    const keyMaterial = Buffer.from(rawSecret, 'utf8');
    const emptySalt = Buffer.alloc(0);
    cachedEncryptionKey = Buffer.from(
      hkdfSync('sha256', keyMaterial, emptySalt, Buffer.from('ft-transcendence-totp-secret-v1', 'utf8'), 32),
    );
    cachedRecoveryKey = Buffer.from(
      hkdfSync('sha256', keyMaterial, emptySalt, Buffer.from('ft-transcendence-recovery-code-v1', 'utf8'), 32),
    );
    cachedRawSecret = rawSecret;
  }
  return {
    encryptionKey: cachedEncryptionKey,
    recoveryKey: cachedRecoveryKey,
  };
}

export function encodeBase32(bytes: Buffer): string {
  let output = '';
  let bits = 0;
  let value = 0;
  let index = 0;

  while (index < bytes.length) {
    value = (value << 8) | bytes[index];
    bits = bits + 8;
    while (bits >= 5) {
      output = output + BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits = bits - 5;
    }
    index++;
  }

  if (bits > 0) {
    output = output + BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function decodeBase32(secret: string): Buffer {
  const cleaned = secret.replace(/[\s=-]+/g, '').toUpperCase();
  const output: number[] = [];
  let bits = 0;
  let value = 0;
  let index = 0;

  while (index < cleaned.length) {
    const charIndex = BASE32_ALPHABET.indexOf(cleaned[index]);
    if (charIndex === -1) {
      throw new Error('Invalid Base32 character in TOTP secret');
    }
    value = (value << 5) | charIndex;
    bits = bits + 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits = bits - 8;
    }
    index++;
  }

  return Buffer.from(output);
}

export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(20));
}

export function buildOtpauthUrl(email: string, secret: string): string {
  const label = `${encodeURIComponent(TOTP_ISSUER)}:${encodeURIComponent(email)}`;
  const params = new URLSearchParams({
    secret,
    issuer: TOTP_ISSUER,
    algorithm: 'SHA1',
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function getTotpStep(timestampMs: number = Date.now()): number {
  return Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
}

// RFC 6238 / RFC 4226 TOTP calculation using HMAC-SHA1 and dynamic truncation
export function generateTotpCodeForStep(secret: string, step: number): string {
  const key = decodeBase32(secret);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step), 0);

  const digest = createHmac('sha1', key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, '0');
}

export function generateTotpCode(secret: string, timestampMs: number = Date.now()): string {
  return generateTotpCodeForStep(secret, getTotpStep(timestampMs));
}

function codesEqual(left: string, right: string): boolean {
  const leftBuf = Buffer.from(left, 'utf8');
  const rightBuf = Buffer.from(right, 'utf8');
  if (leftBuf.length !== rightBuf.length) {
    return false;
  }
  return timingSafeEqual(leftBuf, rightBuf);
}

export interface VerifyTotpOptions {
  nowMs?: number;
  lastAcceptedStep?: number | null;
}

// returns the matched 30s time-step when valid, or null when wrong or replayed
export function verifyTotpCode(secret: string, rawCode: string, options: VerifyTotpOptions = {}): number | null {
  const normalized = rawCode.replace(/\s+/g, '');
  if (/^\d{6}$/.test(normalized) === false) {
    return null;
  }

  let nowMs = Date.now();
  if (options.nowMs !== undefined) {
    nowMs = options.nowMs;
  }
  let lastAcceptedStep: number | null = null;
  if (options.lastAcceptedStep !== undefined) {
    lastAcceptedStep = options.lastAcceptedStep;
  }
  const currentStep = getTotpStep(nowMs);

  let delta = -TOTP_WINDOW;
  while (delta <= TOTP_WINDOW) {
    const candidateStep = currentStep + delta;
    if (candidateStep >= 0) {
      const expected = generateTotpCodeForStep(secret, candidateStep);
      if (codesEqual(expected, normalized) === true) {
        if (lastAcceptedStep !== null && candidateStep <= lastAcceptedStep) {
          return null;
        }
        return candidateStep;
      }
    }
    delta++;
  }

  return null;
}

// encrypt totp secrets at rest with AES-256-GCM so a raw db leak does not expose live authenticator seeds
export function encryptTotpSecret(plainSecret: string): string {
  const { encryptionKey } = getDerivedKeys();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(plainSecret, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${SECRET_ENCRYPTION_VERSION}:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptTotpSecret(storedValue: string): string {
  const parts = storedValue.split(':');
  if (parts.length !== 4 || parts[0] !== SECRET_ENCRYPTION_VERSION) {
    throw new Error('Invalid encrypted TOTP secret format');
  }
  const { encryptionKey } = getDerivedKeys();
  const iv = Buffer.from(parts[1], 'hex');
  const authTag = Buffer.from(parts[2], 'hex');
  const ciphertext = Buffer.from(parts[3], 'hex');
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

function generateSingleRecoveryCode(): string {
  let raw = '';
  const totalLength = RECOVERY_SEGMENT_LENGTH * 2;
  let index = 0;
  while (index < totalLength) {
    raw = raw + RECOVERY_ALPHABET[randomInt(0, RECOVERY_ALPHABET.length)];
    index++;
  }
  return `${raw.slice(0, RECOVERY_SEGMENT_LENGTH)}-${raw.slice(RECOVERY_SEGMENT_LENGTH)}`;
}

export function generateRecoveryCodes(count: number = RECOVERY_CODE_COUNT): string[] {
  const codes = new Set<string>();
  while (codes.size < count) {
    codes.add(generateSingleRecoveryCode());
  }
  return Array.from(codes);
}

export function normalizeRecoveryCode(rawCode: string): string {
  return rawCode.replace(/[\s-]+/g, '').toUpperCase();
}

// recovery codes have 40 bits of uniform entropy; keyed HMAC-SHA256 prevents plaintext storage while allowing direct lookup
export function hashRecoveryCode(rawCode: string): string {
  const { recoveryKey } = getDerivedKeys();
  return createHmac('sha256', recoveryKey).update(normalizeRecoveryCode(rawCode)).digest('hex');
}
