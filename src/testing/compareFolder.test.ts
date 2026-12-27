/**
 * @file   src/testing/compareFolder.test.ts
 * @brief  Where a comparison lives and how it goes (K140).
 *
 * Responsibility: the folder is `<root>/<game>/<kit version>`; a new comparison first deletes the
 *                 previous one and a clone that was left, so one exists at a time; a game's name
 *                 and every path are checked, nothing is made or deleted outside the roots;
 *                 `cleanGame` deletes the game's folder, the root when it is then empty and the
 *                 clone, and reports what it could not delete (a folder that cannot be removed, or
 *                 one that is still there after); a folder that is not there is nothing to
 *                 delete. The deletion that fails is made to fail here, by name.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync as realRm,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  checkedGame,
  cleanClone,
  cleanGame,
  cleanMade,
  defaultPlaces,
  placesFor,
  freshFolder,
  MARKER,
  within,
  withRoot,
  type Places,
} from './compareFolder.js';
import { gameConfigFor } from '../../tests/compareKit.js';

// A deletion that fails for `stuck` (it throws) and for `ghost` (it says nothing and does nothing).
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  return {
    ...fs,
    rmSync: (path: string, options: Parameters<typeof fs.rmSync>[1]) => {
      if (path.includes('stuck')) throw new Error('EBUSY: in use');
      if (path.includes('ghost')) return;
      fs.rmSync(path, options);
    },
  };
});

let base = '';
let places: Places = defaultPlaces();

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-test-'));
  places = { root: join(base, 'SeasonalCompare'), cloneRoot: join(base, 'Clone') };
});

afterEach(() => {
  realRm(base, { recursive: true, force: true });
});

const touch = (...parts: string[]): void => {
  mkdirSync(join(...parts), { recursive: true });
  writeFileSync(join(...parts, 'a.png'), 'x');
};

// A comparison the tool made: a version folder with its marker.
const made = (...parts: string[]): void => {
  touch(...parts);
  writeFileSync(join(...parts, MARKER), '0.50.1 2026-12-01\n');
};

describe('the places', () => {
  it('name no shared default folder: it comes from --root, the variable or the game', () => {
    expect(defaultPlaces().root).toBe('');
    expect(defaultPlaces().cloneRoot.endsWith('SeasonalCompareClone')).toBe(true);
    const repo = join(base, 'game');
    mkdirSync(repo, { recursive: true });
    const own = gameConfigFor(base);
    writeFileSync(join(repo, 'package.json'), JSON.stringify({ seasonalKit: own }));
    expect(placesFor(defaultPlaces(), undefined, repo).root).toBe(join(base, 'cases') + '-compare');
    expect(placesFor(places, undefined, repo)).toBe(places);
    expect(placesFor(defaultPlaces(), join(base, 'named'), repo).root).toBe(join(base, 'named'));
  });

  it('refuse a game that is not a name, and a path outside the root', () => {
    expect(() => checkedGame('../x')).toThrow('letters, digits');
    expect(checkedGame('mini-games')).toBe('mini-games');
    expect(() => within(places.root, '..', 'elsewhere')).toThrow('outside');
    expect(within(places.root, 'cases', '1.0.0')).toBe(join(places.root, 'cases', '1.0.0'));
  });
});

describe('freshFolder', () => {
  it('makes <root>/<game>/<kit version> and first deletes the game’s previous comparison and clone', () => {
    made(places.root, 'cases', '0.50.1');
    touch(places.cloneRoot, 'cases');
    touch(places.root, 'bingo', '0.50.1');
    const folder = freshFolder(places, 'cases', '0.51.0');
    expect(folder).toBe(join(places.root, 'cases', '0.51.0'));
    expect(existsSync(join(places.root, 'cases', '0.50.1'))).toBe(false);
    expect(existsSync(join(places.cloneRoot, 'cases'))).toBe(false);
    // Another game's comparison is not this game's to delete.
    expect(existsSync(join(places.root, 'bingo', '0.50.1', 'a.png'))).toBe(true);
  });

  it('stops where the previous comparison cannot be deleted, so two never exist', () => {
    made(places.root, 'stuck', '0.50.1');
    expect(() => freshFolder(places, 'stuck', '0.51.0')).toThrow('could not be deleted');
  });
});

describe('what a new comparison deletes (since v0.58.0)', () => {
  it('writes the marker, one line with the version and the date, into the version folder', () => {
    const folder = freshFolder(places, 'cases', '0.51.0');
    expect(readFileSync(join(folder, MARKER), 'utf8')).toMatch(/^0\.51\.0 \d{4}-\d{2}-\d{2}\n$/);
  });

  it('keeps a file or folder of the game’s own and the folders that hold it', () => {
    made(places.root, 'cases', '0.50.1');
    touch(places.root, 'cases', 'notes');
    writeFileSync(join(places.root, 'cases', 'owner.txt'), 'mine');
    touch(places.root, 'cases', '0.49.0');
    freshFolder(places, 'cases', '0.51.0');
    expect(existsSync(join(places.root, 'cases', '0.50.1'))).toBe(false);
    expect(existsSync(join(places.root, 'cases', 'notes', 'a.png'))).toBe(true);
    expect(existsSync(join(places.root, 'cases', 'owner.txt'))).toBe(true);
    // A version folder without the marker is not the tool's: it stays.
    expect(existsSync(join(places.root, 'cases', '0.49.0', 'a.png'))).toBe(true);
  });

  it('removes the game folder and the root once nothing else is in them', () => {
    made(places.root, 'cases', '0.50.1');
    expect(cleanMade(places, 'cases').deleted).toEqual([
      join(places.root, 'cases', '0.50.1'),
      join(places.root, 'cases'),
      places.root,
    ]);
    expect(existsSync(places.root)).toBe(false);
    expect(cleanMade(places, 'cases')).toEqual({ deleted: [], left: [] });
  });

  it('leaves --clean as it is: the whole game folder, a file of the game’s own too', () => {
    made(places.root, 'cases', '0.50.1');
    writeFileSync(join(places.root, 'cases', 'owner.txt'), 'mine');
    expect(cleanGame(places, 'cases').deleted).toContain(join(places.root, 'cases'));
    expect(existsSync(join(places.root, 'cases'))).toBe(false);
  });
});

describe('the root', () => {
  it('is the folder named, else SK_COMPARE_ROOT, else none yet', () => {
    const named = join(base, 'elsewhere');
    expect(withRoot(places, named).root).toBe(named);
    expect(withRoot(places, named).cloneRoot).toBe(places.cloneRoot);
    expect(withRoot(places, undefined)).toBe(places);
    expect(withRoot(places, '')).toBe(places);
    vi.stubEnv('SK_COMPARE_ROOT', named);
    expect(defaultPlaces().root).toBe(named);
    vi.stubEnv('SK_COMPARE_ROOT', '');
    expect(defaultPlaces().root).toBe('');
    vi.unstubAllEnvs();
  });
});

describe('cleanGame', () => {
  it('deletes the folder, the root when it is empty, and the clone, and says each', () => {
    touch(places.root, 'cases', '0.51.0', 'old');
    touch(places.cloneRoot, 'cases', 'repo');
    const done = cleanGame(places, 'cases');
    expect(done.left).toEqual([]);
    expect(done.deleted).toEqual([
      join(places.root, 'cases'),
      places.root,
      join(places.cloneRoot, 'cases'),
      places.cloneRoot,
    ]);
    expect([existsSync(places.root), existsSync(places.cloneRoot)]).toEqual([false, false]);
  });

  it('leaves the root where another game still has a comparison', () => {
    touch(places.root, 'cases', '0.51.0');
    touch(places.root, 'bingo', '0.51.0');
    expect(cleanGame(places, 'cases').deleted).toEqual([join(places.root, 'cases')]);
    expect(existsSync(join(places.root, 'bingo', '0.51.0'))).toBe(true);
  });

  it('has nothing to delete where nothing is', () => {
    expect(cleanGame(places, 'cases')).toEqual({ deleted: [], left: [] });
  });

  it('reports a folder it cannot delete, and one that is still there, by name', () => {
    touch(places.root, 'stuck', '0.51.0');
    touch(places.root, 'ghost', '0.51.0');
    expect(cleanGame(places, 'stuck').left[0]).toContain(`${join(places.root, 'stuck')}: EBUSY`);
    expect(cleanGame(places, 'ghost').left).toEqual([`${join(places.root, 'ghost')}: still there`]);
  });

  it('cleanClone deletes only the clone', () => {
    touch(places.root, 'cases', '0.51.0');
    touch(places.cloneRoot, 'cases');
    expect(cleanClone(places, 'cases').deleted).toEqual([
      join(places.cloneRoot, 'cases'),
      places.cloneRoot,
    ]);
    expect(existsSync(join(places.root, 'cases', '0.51.0'))).toBe(true);
  });
});
