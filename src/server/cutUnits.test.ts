/**
 * @file   src/server/cutUnits.test.ts
 * @brief  The one cut of a string to UTF-16 units.
 *
 * Responsibility: a short text stays whole; a longer one is cut to the units; a cut that would
 *                 leave half of a character (an emoji is two units) drops that half too.
 * Depends on:     vitest, ./cutUnits
 * Source:         new in the kit (audit 2026-12-26, 08-10).
 */
import { describe, expect, it } from 'vitest';

import { cutUnits } from './cutUnits.js';

describe('cutUnits', () => {
  it('keeps a short text whole and cuts a long one to the units', () => {
    expect(cutUnits('abc', 5)).toBe('abc');
    expect(cutUnits('abcdef', 4)).toBe('abcd');
  });

  it('never leaves half of a character at the end', () => {
    const text = 'ab😀cd';
    expect(cutUnits(text, 4)).toBe('ab😀');
    expect(cutUnits(text, 3)).toBe('ab');
  });

  it('leaves a text that is not longer than the limit as it is', () => {
    expect(cutUnits('ab\uD83D', 3)).toBe('ab\uD83D');
  });
});
