/**
 * @file   src/testing/gameConfig.test.ts
 * @brief  A game's own port and folder: no shared default (K178).
 *
 * Responsibility: the config comes from the game's package.json, else from `SK_GAME_CONFIG`; a
 *                 game without one, or with a wrong one, is refused; a relative folder lies under
 *                 the home folder (Windows) or the temp folder; a play spec on another port is
 *                 refused.
 * Depends on:     vitest, ./gameConfig; node:fs
 * Source:         new in the kit.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { baseUrlOf, gameConfig } from './gameConfig.js';

let repo = '';
beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'sk-config-'));
  vi.stubEnv('SK_GAME_CONFIG', '');
  vi.stubEnv('SK_PLAY_PORT', '');
});
afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
  vi.unstubAllEnvs();
});

const write = (seasonalKit: unknown): void => {
  writeFileSync(join(repo, 'package.json'), JSON.stringify({ seasonalKit }));
};

describe('gameConfig', () => {
  it('reads the game, its port and its folder, the folder under the home folder', () => {
    write({ game: 'bingo', port: 5392, folder: 'SeasonalPlay/bingo' });
    const home = platform() === 'win32' ? homedir() : tmpdir();
    expect(gameConfig(repo)).toEqual({
      game: 'bingo',
      port: 5392,
      folder: join(home, 'SeasonalPlay', 'bingo'),
    });
  });

  it.each([
    ['no entry', undefined],
    ['no port', { game: 'bingo', folder: 'x' }],
    ['a port out of range', { game: 'bingo', port: 70000, folder: 'x' }],
    ['no folder', { game: 'bingo', port: 5392, folder: '' }],
    ['a game that is no name', { game: '../x', port: 5392, folder: 'x' }],
  ])('refuses %s', (_what, entry) => {
    write(entry);
    expect(() => gameConfig(repo)).toThrow('needs "seasonalKit"');
  });

  it('reads the package.json where the variable is not there at all', () => {
    vi.stubEnv('SK_GAME_CONFIG', undefined);
    write({ game: 'bingo', port: 5392, folder: repo });
    expect(gameConfig(repo).folder).toBe(repo);
  });

  it('takes SK_GAME_CONFIG where it is set', () => {
    vi.stubEnv('SK_GAME_CONFIG', JSON.stringify({ game: 'cases', port: 5480, folder: repo }));
    expect(gameConfig(repo)).toEqual({ game: 'cases', port: 5480, folder: repo });
  });
});

describe('SK_PLAY_PORT (K316)', () => {
  it('replaces the config port, in the package.json and in SK_GAME_CONFIG alike', () => {
    write({ game: 'bingo', port: 5392, folder: repo });
    vi.stubEnv('SK_PLAY_PORT', '5555');
    expect(gameConfig(repo).port).toBe(5555);
    vi.stubEnv('SK_GAME_CONFIG', JSON.stringify({ game: 'cases', port: 5480, folder: repo }));
    expect(gameConfig(repo).port).toBe(5555);
  });

  it('leaves the config port where it is empty', () => {
    write({ game: 'bingo', port: 5392, folder: repo });
    vi.stubEnv('SK_PLAY_PORT', '');
    expect(gameConfig(repo).port).toBe(5392);
  });

  it.each(['abc', '0', '70000', '55.5'])('refuses %s', (asked) => {
    write({ game: 'bingo', port: 5392, folder: repo });
    vi.stubEnv('SK_PLAY_PORT', asked);
    expect(() => gameConfig(repo)).toThrow('SK_PLAY_PORT');
  });
});

describe('baseUrlOf', () => {
  const config = { game: 'bingo', port: 5392, folder: '/x' };

  it('is the game’s port, or the spec’s address on that port', () => {
    expect(baseUrlOf(config, undefined)).toBe('http://127.0.0.1:5392');
    expect(baseUrlOf(config, '')).toBe('http://127.0.0.1:5392');
    expect(baseUrlOf(config, 'http://localhost:5392/games/bingo/')).toBe(
      'http://localhost:5392/games/bingo/',
    );
  });

  it('refuses a spec on another port', () => {
    expect(() => baseUrlOf(config, 'http://127.0.0.1:4400')).toThrow('fixed port is 5392');
  });
});
