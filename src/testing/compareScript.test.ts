/**
 * @file   src/testing/compareScript.test.ts
 * @brief  What `sk-compare` installs in the base clone and what it runs there (v0.53.0, K140).
 *
 * Responsibility: the install follows the clone's lockfile (pnpm, npm, yarn; none is none) and never
 *                 runs install scripts; a `--run` that is a package script the base has not got is
 *                 the adoption's script body with its arguments, one the base has, and any other
 *                 command, run as they are; the environment puts the clone's `.bin` first on the
 *                 `PATH`. All on temporary folders of this test's own.
 * Depends on:     vitest, node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { baseEnv, baseRun, installCommand } from './compareScript.js';

let base = '';
let repo = '';
let clone = '';
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'sk-compare-script-'));
  [repo, clone] = [join(base, 'game'), join(base, 'clone')];
  mkdirSync(repo);
  mkdirSync(clone);
});
afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

const scripts = (dir: string, value: Record<string, string>): void => {
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: value }));
};

describe('installCommand', () => {
  it('is the lockfile’s package manager, frozen, without install scripts; no lockfile, none', () => {
    expect(installCommand(clone)).toBeUndefined();
    writeFileSync(join(clone, 'yarn.lock'), '');
    expect(installCommand(clone)).toBe('yarn install --frozen-lockfile --ignore-scripts');
    writeFileSync(join(clone, 'package-lock.json'), '');
    expect(installCommand(clone)).toBe('npm ci --ignore-scripts');
    writeFileSync(join(clone, 'pnpm-lock.yaml'), '');
    expect(installCommand(clone)).toBe('pnpm install --frozen-lockfile --ignore-scripts');
  });
});

describe('baseRun', () => {
  it('runs the adoption’s script body, with the arguments, where the base has no such script', () => {
    scripts(repo, { compare: 'playwright test e2e/compare.spec.ts' });
    scripts(clone, { build: 'vite build' });
    expect(baseRun('pnpm compare', repo, clone)).toEqual({
      command: 'playwright test e2e/compare.spec.ts',
      fromAdoption: true,
    });
    expect(baseRun('npm run compare --project=c', repo, clone).command).toBe(
      'playwright test e2e/compare.spec.ts --project=c',
    );
  });

  it('runs the command as it is: a script the base has, one nobody has, any other command', () => {
    scripts(repo, { compare: 'new body' });
    scripts(clone, { compare: 'old body' });
    expect(baseRun('pnpm compare', repo, clone).fromAdoption).toBe(false);
    expect(baseRun('pnpm other', repo, clone)).toEqual({
      command: 'pnpm other',
      fromAdoption: false,
    });
    expect(baseRun('node capture.mjs', repo, clone).fromAdoption).toBe(false);
    // No package.json at all, on either side.
    rmSync(join(repo, 'package.json'));
    expect(baseRun('pnpm compare', repo, clone).fromAdoption).toBe(false);
    writeFileSync(join(repo, 'package.json'), '{}');
    expect(baseRun('pnpm compare', repo, clone).fromAdoption).toBe(false);
  });
});

describe('baseEnv', () => {
  it('puts the clone’s node_modules/.bin first on the PATH', () => {
    const [value] = Object.values(baseEnv(clone));
    expect(value?.startsWith(`${join(clone, 'node_modules', '.bin')}${delimiter}`)).toBe(true);
  });

  it('works on an environment that has no PATH at all', () => {
    for (const key of Object.keys(process.env)) {
      if (key.toLowerCase() === 'path') vi.stubEnv(key, undefined);
    }
    try {
      expect(baseEnv(clone)).toEqual({
        PATH: `${join(clone, 'node_modules', '.bin')}${delimiter}`,
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
