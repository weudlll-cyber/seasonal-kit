/**
 * @file   src/server/totp.test.ts
 * @brief  TOTP against RFC 6238's SHA-1 vectors; the drift window; replay; constant work;
 *         base32; the otpauth link; new secrets.
 *
 * Responsibility: the six-digit codes of RFC 6238 appendix B; a code matches its own step and
 *                 one either side, never two away; a step at or before the last one used is
 *                 refused (a code works once; null: never used); a code that is no six digits
 *                 is refused before any work; all three candidates are compared every time,
 *                 whichever matches. Base32 follows RFC 4648 §10 and decodes back. The link
 *                 names the game as issuer. A new secret is 20 random bytes. Mini Games'
 *                 totp.test.ts (866df03) and Bingo's (a43209a), plus the replay with a null last
 *                 step and the constant work.
 *                 The limits of TOTP follow (moved from ./edges.test.ts, audit 08-13): a secret of
 *                 16 bytes, the first step, a step later than the last used, and the base32 vectors
 *                 of RFC 4648.
 * Depends on:     vitest, node:crypto
 * Spec:           RFC 6238 appendix B; RFC 4648 §10
 */
import * as crypto from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import {
  base32Decode,
  base32Encode,
  hotp,
  matchingStep,
  newSecret,
  otpauthUri,
  stepAt,
} from './totp.js';

vi.mock('node:crypto', async (importOriginal) => {
  const real = await importOriginal<typeof crypto>();
  return { ...real, timingSafeEqual: vi.fn(real.timingSafeEqual) };
});

const RFC_SECRET = new TextEncoder().encode('12345678901234567890');
const NOW = 1234567890_000;

describe('TOTP (RFC 6238, SHA-1)', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('at %i s gives %s', (seconds, code) => {
    expect(hotp(RFC_SECRET, stepAt(seconds * 1000))).toBe(code);
  });

  it('accepts one step of drift either way, not two', () => {
    const step = stepAt(NOW);
    for (const d of [-1, 0, 1]) {
      expect(matchingStep(RFC_SECRET, hotp(RFC_SECRET, step + d), NOW, null)).toBe(step + d);
    }
    expect(matchingStep(RFC_SECRET, hotp(RFC_SECRET, step + 2), NOW, null)).toBeNull();
    expect(matchingStep(RFC_SECRET, hotp(RFC_SECRET, step - 2), NOW, null)).toBeNull();
  });

  it('refuses a replayed code: a step at or before the last one used', () => {
    const step = stepAt(NOW);
    const code = hotp(RFC_SECRET, step);
    expect(matchingStep(RFC_SECRET, code, NOW, null)).toBe(step);
    expect(matchingStep(RFC_SECRET, code, NOW, step)).toBeNull();
    expect(matchingStep(RFC_SECRET, code, NOW, step + 1)).toBeNull();
    expect(matchingStep(RFC_SECRET, code, NOW, step - 1)).toBe(step);
    // The previous step's code after the current one was used: refused too.
    expect(matchingStep(RFC_SECRET, hotp(RFC_SECRET, step - 1), NOW, step)).toBeNull();
  });

  it.each(['', '12345', '1234567', '12a456', ' 123456', '١٢٣٤٥٦'])(
    'refuses %j before any work',
    (code) => {
      vi.mocked(crypto.timingSafeEqual).mockClear();
      expect(matchingStep(RFC_SECRET, code, NOW, null)).toBeNull();
      expect(crypto.timingSafeEqual).not.toHaveBeenCalled();
    },
  );

  it('compares all three candidates in constant time, whichever matches', () => {
    const step = stepAt(NOW);
    for (const d of [-1, 0, 1]) {
      vi.mocked(crypto.timingSafeEqual).mockClear();
      matchingStep(RFC_SECRET, hotp(RFC_SECRET, step + d), NOW, null);
      expect(crypto.timingSafeEqual).toHaveBeenCalledTimes(3);
    }
    vi.mocked(crypto.timingSafeEqual).mockClear();
    matchingStep(RFC_SECRET, '000001', NOW, null);
    expect(crypto.timingSafeEqual).toHaveBeenCalledTimes(3);
  });

  it('draws a new 20-byte secret each time', () => {
    const a = newSecret();
    expect(a).toHaveLength(20);
    expect(Buffer.from(a).equals(Buffer.from(newSecret()))).toBe(false);
  });
});

describe('base32 (RFC 4648)', () => {
  it.each([
    ['', ''],
    ['f', 'MY'],
    ['fo', 'MZXQ'],
    ['foo', 'MZXW6'],
    ['foob', 'MZXW6YQ'],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI'],
  ])('encodes %j as %s, and gives null for it as a secret (under 16 bytes)', (text, encoded) => {
    expect(base32Encode(new TextEncoder().encode(text))).toBe(encoded);
    // V0.8.0 pass, review 1, finding 3: an empty or short text is no secret ("" used to decode to 0
    // bytes).
    expect(base32Decode(encoded)).toBeNull();
  });

  it('decodes lower case, padding and spaces, refuses other characters, round-trips a secret', () => {
    const text = 'foobarfoobarfoobar';
    const spaced = `${base32Encode(new TextEncoder().encode(text)).toLowerCase()} ====`;
    expect(new TextDecoder().decode(base32Decode(spaced) ?? undefined)).toBe(text);
    expect(base32Decode('MZ1W'.repeat(8))).toBeNull();
    const secret = newSecret();
    expect(base32Decode(base32Encode(secret))).toEqual(secret);
  });

  // V0.8.0 pass, review 3, finding 4: an odd clock matches nothing instead of throwing.
  it.each([Number.NaN, Number.POSITIVE_INFINITY, 0, 29_999, -60_000])(
    'matches nothing at the time %s',
    (now) => {
      expect(matchingStep(RFC_SECRET, '287082', now, null)).toBeNull();
    },
  );

  it('refuses a secret under 16 bytes everywhere', () => {
    const short = new Uint8Array(15);
    expect(() => hotp(short, 1)).toThrow(RangeError);
    expect(matchingStep(short, hotp(RFC_SECRET, stepAt(NOW)), NOW, null)).toBeNull();
    expect(matchingStep(new Uint8Array(0), '000000', NOW, null)).toBeNull();
  });

  it('builds the otpauth link with the game as issuer and the base32 secret', () => {
    const uri = otpauthUri(RFC_SECRET, 'dev-admin', 'Seasonal Bingo Royale');
    expect(uri.startsWith('otpauth://totp/Seasonal%20Bingo%20Royale%3Adev-admin?')).toBe(true);
    // V0.8.0 pass, review 2, finding 4: "%20", never "+", in the query too.
    expect(uri).toContain('&issuer=Seasonal%20Bingo%20Royale&');
    expect(uri).not.toContain('+');
    const query = new URL(uri).searchParams;
    expect(query.get('secret')).toBe(base32Encode(RFC_SECRET));
    expect(query.get('issuer')).toBe('Seasonal Bingo Royale');
    expect([query.get('algorithm'), query.get('digits'), query.get('period')]).toEqual([
      'SHA1',
      '6',
      '30',
    ]);
  });
});

describe('TOTP at its limits', () => {
  const secret = (n: number) => new Uint8Array(n).fill(7);

  it('works with a secret of 16 bytes and refuses 15, in words', () => {
    expect(hotp(secret(16), 1)).toMatch(/^\d{6}$/);
    expect(() => hotp(secret(15), 1)).toThrow('A TOTP secret needs 16 bytes or more');
    const code = hotp(secret(16), 5);
    expect(matchingStep(secret(16), code, 5 * 30_000, null)).toBe(5);
    expect(matchingStep(secret(15), code, 5 * 30_000, null)).toBeNull();
  });

  it('knows the first step, and a step later than the last used', () => {
    const key = secret(20);
    expect(matchingStep(key, hotp(key, 1), 30_000, null)).toBe(1);
    expect(stepAt(30_000)).toBe(1);
    expect(matchingStep(key, hotp(key, 10), 10 * 30_000, 9)).toBe(10);
    expect(matchingStep(key, hotp(key, 10), 10 * 30_000, 10)).toBeNull();
    expect(matchingStep(key, hotp(key, 9), 10 * 30_000, 8)).toBe(9);
    expect(matchingStep(key, hotp(key, 11), 10 * 30_000, 10)).toBe(11);
  });

  it('takes the step before the first as well: its code works at the first step', () => {
    // At step 1 the candidates are 0, 1 and 2; a code of step 0 is the earlier one, never used.
    const key = secret(20);
    expect(matchingStep(key, hotp(key, 0), 30_000, null)).toBe(0);
    expect(matchingStep(key, hotp(key, 0), 30_000, 0)).toBeNull();
  });

  it.each([
    ['', ''],
    ['f', 'MY'],
    ['fo', 'MZXQ'],
    ['foo', 'MZXW6'],
    ['foob', 'MZXW6YQ'],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI'],
  ])('base32 of "%s" is %s (RFC 4648), without padding', (plain, coded) => {
    expect(base32Encode(Buffer.from(plain))).toBe(coded);
  });

  it('decodes 16 bytes and refuses 15', () => {
    expect(base32Decode(base32Encode(secret(16)))).toEqual(secret(16));
    expect(base32Decode(base32Encode(secret(15)))).toBeNull();
  });
});
