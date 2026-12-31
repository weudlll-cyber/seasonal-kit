/**
 * @file   src/testing/captureTake.test.ts
 * @brief  A take on disk: the names of its pictures and its list.
 *
 * Responsibility: `fileOf` names a picture from screen, size, scheme and mode; `keyOf` tells pictures apart;
 *                 a folder with no `take.json` has no earlier entries and cannot be read as a take; one with
 *                 entries gives them back for a second call to add to; a screen name given twice, in the call
 *                 or in an earlier one, is refused with the names.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         the tests of the former `compareEntries.ts` (K140, v0.52.1), with the scheme and the mode.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  earlierEntries,
  fileOf,
  keyOf,
  readTake,
  writeTake,
  type TakeEntry,
} from './captureTake.js';

let out = '';
beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'sk-take-'));
});
afterEach(() => {
  rmSync(out, { recursive: true, force: true });
});

const entry: TakeEntry = {
  screen: 'Start card',
  size: '390x844',
  scheme: 'dark',
  mode: 'embedded',
  file: 'start-card__390x844__dark__embedded.png',
};

describe('fileOf and keyOf', () => {
  it('name a picture from its screen, size, scheme and mode', () => {
    const size = { width: 390, height: 844 };
    expect(fileOf('Start card!', size, 'dark', 'embedded')).toBe(entry.file);
    expect(fileOf('Start card', size, 'light', 'alone')).toBe('start-card__390x844__light.png');
    expect(keyOf(entry)).toBe('Start card @ 390x844 dark embedded');
    expect(keyOf({ ...entry, mode: 'alone' })).toBe('Start card @ 390x844 dark');
  });
});

describe('a take', () => {
  it('is written and read back, and a folder that is not one is refused', () => {
    writeTake(out, [entry]);
    expect(readTake(out)).toEqual([entry]);
    expect(() => readTake(join(out, 'none'))).toThrow('did not run');
  });

  it('has no earlier entries before a first call, and gives them after it', () => {
    expect(earlierEntries(out, [{ name: 'a' }])).toEqual([]);
    writeTake(out, [entry]);
    expect(earlierEntries(out, [{ name: 'other' }])).toEqual([entry]);
  });

  it('refuses a screen name given twice, in the call or in an earlier one', () => {
    writeTake(out, [entry]);
    expect(() => earlierEntries(out, [{ name: 'Start card' }])).toThrow(
      'screen names given twice: Start card',
    );
    expect(() => earlierEntries(join(out, 'fresh'), [{ name: 'x' }, { name: 'x' }])).toThrow(
      'screen names given twice: x',
    );
  });
});
