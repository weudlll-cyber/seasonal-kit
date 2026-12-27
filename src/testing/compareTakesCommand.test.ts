/**
 * @file   src/testing/compareTakesCommand.test.ts
 * @brief  The command `sk-compare takes`: the exit code, the lines it says and what it refuses.
 *
 * Responsibility: two equal takes end 0; a changed picture ends 1 and is listed; a third take and `--night` are
 *                 read and said; a wrong take, a missing `--out` or a missing night end 2 with the usage;
 *                 `--help` says the usage and ends 0.
 * Depends on:     vitest, node:fs, node:os, node:path, ./captureTake, ./png
 * Source:         new in the kit (test tools, step 2).
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { writeTake } from './captureTake.js';
import { runTakes, takesUsage } from './compareTakesCommand.js';
import { encodePng } from './png.js';

let root = '';
let said: string[] = [];
const say = (line: string): void => void said.push(line);
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sk-takes-cmd-'));
  said = [];
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

// A take of one picture with a dark square of `block` px in a white 40x40 picture.
function take(label: string, block: number): string {
  const dir = join(root, label);
  const data = new Uint8Array(40 * 40 * 4).fill(255);
  for (let y = 0; y < block; y += 1) {
    for (let x = 0; x < block; x += 1) data.set([0, 0, 0, 255], (y * 40 + x) * 4);
  }
  writeTake(dir, [{ screen: 'a', size: '40x40', scheme: 'light', mode: 'alone', file: 'a.png' }]);
  writeFileSync(join(dir, 'a.png'), encodePng({ width: 40, height: 40, data }));
  return `${label}=${dir}`;
}

describe('sk-compare takes', () => {
  it('ends 0 where nothing changed', () => {
    const out = join(root, 'out');
    expect(runTakes([take('master', 10), take('branch', 10), '--out', out], say)).toBe(0);
    expect(said[1]).toBe('Changed 0, not comparable 0, of 1');
  });

  it('ends 1 and lists the changed picture where one changed', () => {
    const out = join(root, 'out');
    expect(runTakes([take('master', 10), take('branch', 20), '--out', out], say)).toBe(1);
    expect(said).toContain('  branch: a @ 40x40 light alone: 300 px');
  });

  it('sets several branches against the base and says the night against the night before', () => {
    const night = join(root, 'night');
    runTakes([take('master', 10), take('one', 20), '--out', night], () => undefined);
    const out = join(root, 'out');
    const code = runTakes(
      [take('master', 10), take('one', 20), take('two', 10), '--out', out, '--night', night],
      say,
    );
    expect(code).toBe(1);
    expect(said.at(-1)).toBe('Against the night before: new 0, gone 0, stayed 1');
  });

  it('refuses a wrong take, a missing --out and a night that has no verdict, with the usage', () => {
    for (const argv of [
      ['master', '--out', root],
      [take('master', 1), take('b', 1)],
      [take('master', 1), take('b', 1), '--out', root, '--night', join(root, 'none')],
    ]) {
      said = [];
      expect(runTakes(argv, say)).toBe(2);
      expect(said.at(-1)).toBe(takesUsage);
    }
  });

  it('says the usage for --help', () => {
    expect(runTakes(['--help'], say)).toBe(0);
    expect(said).toEqual([takesUsage]);
  });
});
