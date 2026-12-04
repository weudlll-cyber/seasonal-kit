/**
 * @file   src/testing/compareEntries.test.ts
 * @brief  What an earlier capture call left in a folder (v0.52.1, K140).
 *
 * Responsibility: a folder with no `captures.json` has no earlier entries; one with entries gives
 *                 them back; a screen name that is in them, or that is given twice in the call, is
 *                 refused naming it. On a temporary folder of this test's own.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { earlierEntries } from './compareEntries.js';

let out = '';
beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'sk-compare-entries-'));
});
afterEach(() => {
  rmSync(out, { recursive: true, force: true });
});

describe('earlierEntries', () => {
  it('has none in an empty folder, and gives back what an earlier call wrote', () => {
    expect(earlierEntries(out, [{ name: 'A' }])).toEqual([]);
    const entry = { screen: 'A', size: '1920x950', file: 'a__1920x950.png' };
    writeFileSync(join(out, 'captures.json'), JSON.stringify([entry]));
    expect(earlierEntries(out, [{ name: 'B' }])).toEqual([entry]);
  });

  it('refuses a name that is already there, or that is given twice, and names it', () => {
    writeFileSync(
      join(out, 'captures.json'),
      JSON.stringify([{ screen: 'A', size: '1920x950', file: 'a.png' }]),
    );
    expect(() => earlierEntries(out, [{ name: 'A' }])).toThrow('screen names given twice: A');
    expect(() => earlierEntries(out, [{ name: 'B' }, { name: 'B' }])).toThrow('twice: B');
  });
});
