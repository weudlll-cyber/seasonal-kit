/**
 * @file   src/testing/compareRun.test.ts
 * @brief  The old and the new capture of a game set against each other (K140).
 *
 * Responsibility: a screen that is the same in both runs is unchanged; a screen whose box moved is
 *                 changed, with one side-by-side image in `changed/`; a screen that changes by
 *                 itself (a running clock), one that did not open, and one in a single run are
 *                 not comparable, with the reason, and are never counted changed; a folder with
 *                 no `captures.json` is refused; the index lists the three groups.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CaptureEntry } from './compareCapture.js';
import { compareCaptures, indexText } from './compareRun.js';
import { encodePng } from './png.js';

let base = '';
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-run-'));
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

// A white 100x60 picture with a dark box at `left`.
const shot = (left: number): Buffer => {
  const data = new Uint8Array(100 * 60 * 4).fill(255);
  for (let y = 10; y < 30; y += 1) {
    for (let x = left; x < left + 30; x += 1) data.set([10, 30, 50, 255], (y * 100 + x) * 4);
  }
  return encodePng({ width: 100, height: 60, data });
};

// A run's folder: the pictures by file name, and the entries.
function run(name: string, pictures: Record<string, Buffer>, entries: CaptureEntry[]): string {
  const dir = join(base, name);
  mkdirSync(dir, { recursive: true });
  for (const [file, png] of Object.entries(pictures)) writeFileSync(join(dir, file), png);
  writeFileSync(join(dir, 'captures.json'), JSON.stringify(entries));
  return dir;
}

const entry = (screen: string, notComparable?: string): CaptureEntry => ({
  screen,
  size: '1920x950',
  file: `${screen}.png`,
  ...(notComparable === undefined ? {} : { notComparable }),
});
const meta = { game: 'cases', kit: '0.51.0', base: 'origin/master' };

describe('compareCaptures', () => {
  it('sorts the screens into changed, unchanged and not comparable, and writes the index', () => {
    const old = run(
      'old',
      { 'same.png': shot(10), 'moved.png': shot(10), 'removed.png': shot(10) },
      [entry('same'), entry('moved'), entry('clock', 'it changes by itself'), entry('removed')],
    );
    const now = run('new', { 'same.png': shot(10), 'moved.png': shot(50) }, [
      entry('same'),
      entry('moved'),
      entry('clock'),
      entry('added'),
      entry('shut', 'it did not open: boom'),
    ]);
    const out = join(base, 'out');
    const result = compareCaptures(old, now, out, meta);
    expect(result.unchanged.map((v) => v.screen)).toEqual(['same']);
    expect(result.changed.map((v) => v.screen)).toEqual(['moved']);
    expect(result.notComparable.map((v) => [v.screen, v.reason])).toEqual([
      ['clock', 'it changes by itself'],
      ['added', 'it is in the new run only'],
      ['shut', 'it is in the new run only'],
      ['removed', 'it is in the old run only'],
    ]);
    expect(existsSync(join(out, 'changed', 'moved.png'))).toBe(true);
    expect(existsSync(join(out, 'changed', 'same.png'))).toBe(false);
    const index = readFileSync(join(out, 'index.md'), 'utf8');
    expect(index).toContain('Changed 1, unchanged 1, not comparable 4.');
    expect(index).toContain('- moved @ 1920x950 (changed/moved.png,');
    // The size of the changed area, so a data-only change (a small area) is told from a layout one.
    expect(index).toMatch(/px differ, area \d+x\d+\)/);
    expect(index).toContain('- clock @ 1920x950: it changes by itself');
    expect(index).toContain('deleted after the merge');
  });

  it('takes a screen that did not open in the new run as not comparable, with its reason', () => {
    const old = run('old', { 'a.png': shot(10) }, [entry('a')]);
    const now = run('new', {}, [entry('a', 'it did not open: boom')]);
    const result = compareCaptures(old, now, join(base, 'out'), meta);
    expect(result.notComparable).toEqual([
      { screen: 'a', size: '1920x950', reason: 'it did not open: boom' },
    ]);
    expect(result.changed).toEqual([]);
  });

  it('refuses a folder whose capture did not run', () => {
    const empty = join(base, 'empty');
    mkdirSync(empty);
    const old = run('old', {}, []);
    expect(() => compareCaptures(old, empty, join(base, 'out'), meta)).toThrow('did not run');
  });
});

describe('the index', () => {
  it('says "sizes differ" for the area of two pictures of different sizes', () => {
    const small = encodePng({ width: 50, height: 30, data: new Uint8Array(50 * 30 * 4).fill(255) });
    const old = run('old', { 'a.png': shot(10) }, [entry('a')]);
    const now = run('new', { 'a.png': small }, [entry('a')]);
    const out = join(base, 'out');
    expect(compareCaptures(old, now, out, meta).changed[0]?.area).toBe('sizes differ');
    expect(readFileSync(join(out, 'index.md'), 'utf8')).toContain('area sizes differ)');
  });

  it('writes a changed screen with no details as an empty entry, and "none" under an empty heading', () => {
    const bare = indexText(
      { changed: [{ screen: 'a', size: '1920x950' }], unchanged: [], notComparable: [] },
      meta,
    );
    expect(bare).toContain('- a @ 1920x950 (changed/, 0 px differ, area )');
  });

  it('writes "none" under a heading with nothing in it', () => {
    const text = indexText({ changed: [], unchanged: [], notComparable: [] }, meta);
    expect(text.match(/- none/g)).toHaveLength(3);
  });
});
