import '../src/env.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  signOAuthPendingToken,
  signPendingTwoFactorToken,
  signSessionToken,
  verifyOAuthPendingToken,
  verifyPendingTwoFactorToken,
  verifySessionToken,
} from '../src/auth/jwt.ts';
import { AttemptLimiter } from '../src/auth/rateLimit.ts';
import {
  buildOtpauthUrl,
  decodeBase32,
  decryptTotpSecret,
  encodeBase32,
  encryptTotpSecret,
  generateRecoveryCodes,
  generateTotpCode,
  generateTotpCodeForStep,
  generateTotpSecret,
  getTotpStep,
  hashRecoveryCode,
  verifyTotpCode,
} from '../src/auth/totp.ts';

describe('totp crypto, recovery codes, rate limiting, and token isolation', () => {
  it('matches RFC 6238 SHA-1 test vector and Base32 round-trip', () => {
    const rawBytes = Buffer.from('12345678901234567890', 'ascii');
    const encoded = encodeBase32(rawBytes);
    assert.equal(encoded, 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    assert.deepEqual(decodeBase32(encoded), rawBytes);

    // RFC 6238 Appendix B SHA-1 vector at T = 59s (step 1) -> 94287082, last 6 digits = 287082
    assert.equal(generateTotpCode(encoded, 59_000), '287082');
    assert.equal(generateTotpCodeForStep(encoded, 1), '287082');
  });

  it('verifies codes within +-1 step window and blocks replay of accepted steps', () => {
    const secret = generateTotpSecret();
    const nowMs = 1_700_000_000_000;
    const step = getTotpStep(nowMs);

    const prevCode = generateTotpCodeForStep(secret, step - 1);
    const currCode = generateTotpCodeForStep(secret, step);
    const nextCode = generateTotpCodeForStep(secret, step + 1);
    const oldCode = generateTotpCodeForStep(secret, step - 2);

    assert.equal(verifyTotpCode(secret, prevCode, { nowMs }), step - 1);
    assert.equal(verifyTotpCode(secret, currCode, { nowMs }), step);
    assert.equal(verifyTotpCode(secret, nextCode, { nowMs }), step + 1);
    assert.equal(verifyTotpCode(secret, oldCode, { nowMs }), null);

    const acceptedCodes = new Set([prevCode, currCode, nextCode]);
    let invalidCode = '000000';
    let candidate = 0;
    while (acceptedCodes.has(invalidCode) === true) {
      candidate++;
      invalidCode = String(candidate).padStart(6, '0');
    }
    assert.equal(verifyTotpCode(secret, invalidCode, { nowMs }), null);

    // replay protection: step equal to or below lastAcceptedStep must fail
    assert.equal(verifyTotpCode(secret, currCode, { nowMs, lastAcceptedStep: step }), null);
    assert.equal(verifyTotpCode(secret, prevCode, { nowMs, lastAcceptedStep: step }), null);
    assert.equal(verifyTotpCode(secret, nextCode, { nowMs, lastAcceptedStep: step }), step + 1);

    const otpauthUrl = buildOtpauthUrl('player@example.test', secret);
    assert.match(otpauthUrl, /^otpauth:\/\/totp\/Will%20Freeze%20Together:player%40example\.test\?/);
    assert.equal(otpauthUrl.includes(`secret=${secret}`), true);
  });

  it('encrypts totp secrets at rest with AES-256-GCM and detects tampering', () => {
    const secret = generateTotpSecret();
    const firstCipher = encryptTotpSecret(secret);
    const secondCipher = encryptTotpSecret(secret);

    assert.notEqual(firstCipher, secret);
    assert.notEqual(firstCipher, secondCipher);
    assert.equal(decryptTotpSecret(firstCipher), secret);
    assert.equal(decryptTotpSecret(secondCipher), secret);

    const parts = firstCipher.split(':');
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3].slice(0, -2)}00`;
    assert.throws(() => decryptTotpSecret(tampered));
  });

  it('generates unique formatted recovery codes and normalizes hashes', () => {
    const codes = generateRecoveryCodes(8);
    assert.equal(codes.length, 8);
    assert.equal(new Set(codes).size, 8);

    for (const code of codes) {
      assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    }

    const sample = codes[0];
    assert.equal(hashRecoveryCode(sample), hashRecoveryCode(sample.replace('-', '').toLowerCase()));
    assert.notEqual(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[1]));
  });

  it('enforces rate limit window and resets cleanly', () => {
    const limiter = new AttemptLimiter(3, 60_000);
    const key = '2fa:verify:42';
    const start = 1_000_000;

    assert.equal(limiter.check(key, start).limited, false);
    limiter.recordFailure(key, start);
    limiter.recordFailure(key, start + 1_000);
    assert.equal(limiter.check(key, start + 2_000).limited, false);

    limiter.recordFailure(key, start + 3_000);
    const blocked = limiter.check(key, start + 4_000);
    assert.equal(blocked.limited, true);
    assert.equal(blocked.retryAfterSeconds > 0, true);

    // expires once window passes
    assert.equal(limiter.check(key, start + 61_000).limited, false);

    limiter.recordFailure(key, start + 62_000);
    limiter.recordFailure(key, start + 62_000);
    limiter.recordFailure(key, start + 62_000);
    assert.equal(limiter.check(key, start + 62_000).limited, true);
    limiter.reset(key);
    assert.equal(limiter.check(key, start + 62_000).limited, false);
  });

  it('keeps session, pending 2fa, and oauth pending JWT purposes strictly separated', async () => {
    const sessionToken = await signSessionToken(10);
    const pending2faToken = await signPendingTwoFactorToken(10);
    const oauthPendingToken = await signOAuthPendingToken({
      githubId: '999',
      email: 'octo@example.test',
      suggestedUsername: 'octo',
      reason: 'taken',
    });

    assert.equal(await verifySessionToken(sessionToken), 10);
    assert.equal(await verifySessionToken(pending2faToken), null);
    assert.equal(await verifySessionToken(oauthPendingToken), null);

    assert.equal(await verifyPendingTwoFactorToken(pending2faToken), 10);
    assert.equal(await verifyPendingTwoFactorToken(sessionToken), null);
    assert.equal(await verifyPendingTwoFactorToken(oauthPendingToken), null);

    assert.notEqual(await verifyOAuthPendingToken(oauthPendingToken), null);
    assert.equal(await verifyOAuthPendingToken(sessionToken), null);
    assert.equal(await verifyOAuthPendingToken(pending2faToken), null);
  });
});
