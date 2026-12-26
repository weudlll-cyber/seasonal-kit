/**
 * @file   src/server/returnPath.test.ts
 * @brief  The return path at its limit and the words of its errors.
 *
 * Responsibility: a path of 512 characters is taken and one of 513 is cut back to the base path; a bad base path and a
                  bad login path are named in the error.
 * Depends on:     vitest
 * Source:         new in the kit; moved out of ./edges.test.ts (audit 08-13), where mutation testing
 *                 found these edges unguarded (night audit 2026-11-25, piece 3).
 */
import { describe, expect, it } from 'vitest';

import { safeNext, websiteLoginLocation } from './returnPath.js';

describe('the return path', () => {
  const BASE = '/games/bingo/';

  it('takes a path of 512 characters and refuses one of 513', () => {
    const pad = (n: number) => BASE + 'a'.repeat(n - BASE.length);
    expect(safeNext(pad(512), BASE)).toBe(pad(512));
    expect(safeNext(pad(513), BASE)).toBe(BASE);
  });

  it('names the base path and the login path it refuses', () => {
    expect(() => safeNext('/x', 'bad')).toThrow('Not a base path: bad');
    expect(() => websiteLoginLocation('//x', BASE, '/')).toThrow('Not a path on this site: //x');
  });
});
