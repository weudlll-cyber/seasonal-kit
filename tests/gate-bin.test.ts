/**
 * @file   tests/gate-bin.test.ts
 * @brief  `sk-gate` runs when a game starts it as the package's command, and goes red on a finding (K329).
 *
 * Responsibility: the command is started the way a game starts it: `pnpm exec sk-gate` in a scratch project that has
 *                 the kit as a linked devDependency (a shim in `node_modules/.bin`, the package folder a link). With
 *                 nothing to run it says how it is called and exits 2; with two copies of one function in the project
 *                 and an empty base it exits 1 and names the new finding; with the copy gone it exits 0 and says so.
 *                 Before K329 the file ran `main()` only where `process.argv[1]` equalled its real path, which a link
 *                 never does, so the command did nothing and exited 0 for every finding. `isStarted` compares real
 *                 paths: a link to the file is the file, another file is not, and no argument is not.
 * Depends on:     vitest, node:child_process, node:fs, pnpm, jscpd (the kit's devDependency, linked into the project)
 * Source:         new in the kit (K329; Cases KF-A and Mini Games, adopting v0.69.0).
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isStarted } from '../tools/gate.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const TOOLS = join(ROOT, 'tools');
const SLOW = 180_000;

// A function long enough for jscpd to call it a copy.
const COPY = `export function total(items) {
  let sum = 0;
  for (const item of items) {
    if (item.price > 0 && item.count > 0) {
      sum += item.price * item.count;
    } else if (item.count > 0) {
      sum += item.count;
    }
  }
  const tax = Math.round(sum * 0.2 * 100) / 100;
  return { sum, tax, all: sum + tax, items: items.length };
}
`;

let scratch = '';
let project = '';
let base = '';

// `pnpm` is a script of its own on Windows (`pnpm.cmd`), which only a shell starts: one quoted command line for both.
function pnpm(cwd: string, args: string[]): { status: number | null; out: string } {
  const done = spawnSync(['pnpm', ...args.map((a) => JSON.stringify(a))].join(' '), {
    cwd,
    encoding: 'utf8',
    shell: true,
  });
  return { status: done.status, out: `${done.stdout}${done.stderr}` };
}

beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), 'sk-gate-bin-'));
  project = join(scratch, 'game');
  base = join(scratch, 'base');
  mkdirSync(join(project, 'src'), { recursive: true });
  mkdirSync(base);
  mkdirSync(join(scratch, 'base-lint'));
  writeFileSync(
    join(project, 'package.json'),
    JSON.stringify({
      name: 'scratch-game',
      private: true,
      version: '0.0.0',
      type: 'module',
      devDependencies: { '@seasonal/kit': `link:${ROOT.replaceAll('\\', '/')}` },
    }),
  );
  // The five rule files the gates copy over the base; only jscpd's is read here.
  writeFileSync(
    join(project, '.jscpd.json'),
    JSON.stringify({
      path: ['src'],
      minLines: 5,
      minTokens: 30,
      reporters: ['json'],
      output: '.jscpd-report',
      silent: true,
    }),
  );
  for (const file of [
    'knip.json',
    '.dependency-cruiser.cjs',
    'eslint.config.js',
    'stylelint.config.js',
  ])
    writeFileSync(join(project, file), '{}\n');
  writeFileSync(join(project, 'src', 'a.js'), COPY);
  writeFileSync(join(project, 'src', 'b.js'), COPY);
  const install = pnpm(project, ['install', '--offline', '--ignore-scripts']);
  expect(install.status, install.out).toBe(0);
  // The tool the gate starts is the project's own: the kit's jscpd, linked in.
  symlinkSync(
    join(ROOT, 'node_modules', 'jscpd'),
    join(project, 'node_modules', 'jscpd'),
    'junction',
  );
}, SLOW);

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

describe('sk-gate started as the package command', () => {
  // One `pnpm exec` of the bin: 2 to 4 s alone, 7 to 14 s on a loaded PC, so not under the 5 s of a unit test (K345).
  it('says how it is called and exits 2 with nothing to run', () => {
    const done = pnpm(project, ['exec', 'sk-gate']);
    expect(done.out).toContain('usage: sk-gate <');
    expect(done.status).toBe(2);
  }, 30_000);

  it(
    'goes red on a finding that is new against the base, and names it',
    () => {
      const done = pnpm(project, ['exec', 'sk-gate', 'jscpd', '--base', base]);
      expect(done.out).toMatch(/jscpd: \d+ findings on this tree, 0 on the base, \d+ new/);
      expect(done.out).toContain('new:');
      expect(done.status).toBe(1);
    },
    SLOW,
  );

  it(
    'stays green where the copy is gone',
    () => {
      rmSync(join(project, 'src', 'b.js'));
      const done = pnpm(project, ['exec', 'sk-gate', 'jscpd', '--base', base]);
      expect(done.out).toContain('0 new');
      expect(done.status).toBe(0);
    },
    SLOW,
  );
});

// A lint of the whole sonarjs rule set on head and base: 2 to 4 minutes alone, more than 4 on a loaded PC, so it runs
// where CI is set (GitHub), not in a commit hook or a local run (K345: a run over 5 minutes is GitHub's).
const onGitHub = process.env['CI'] !== undefined;

describe('the base checkout of a game that keeps the sonarjs block as a file of its own', () => {
  it.skipIf(!onGitHub)(
    'gets that file too, so its lint runs on the base as on the head',
    () => {
      // The game's lint config imports the template's block, as the template's own header tells it to.
      writeFileSync(
        join(project, 'eslint.config.js'),
        "import { sonarjsGate } from './eslint-sonarjs.config.js';\nexport default [...sonarjsGate];\n",
      );
      copyFileSync(
        join(ROOT, 'docs', 'templates', 'eslint-sonarjs.config.js'),
        join(project, 'eslint-sonarjs.config.js'),
      );
      mkdirSync(join(project, 'tools'), { recursive: true });
      writeFileSync(join(project, 'tools', 'a.mjs'), 'export const one = 1;\n');
      for (const tool of ['eslint', 'eslint-plugin-sonarjs'])
        symlinkSync(
          join(ROOT, 'node_modules', tool),
          join(project, 'node_modules', tool),
          'junction',
        );
      const done = pnpm(project, [
        'exec',
        'sk-gate',
        'sonarjs',
        '--base',
        join(scratch, 'base-lint'),
      ]);
      expect(done.out).not.toContain('could not run');
      expect(done.out).toMatch(/sonarjs: \d+ findings on this tree, \d+ on the base, 0 new/);
      expect(done.status).toBe(0);
    },
    SLOW,
  );
});

describe('isStarted', () => {
  it('takes a link to the file for the file, and another file or none for not', () => {
    const file = join(TOOLS, 'gate.mjs');
    const link = join(scratch, 'tools-link');
    symlinkSync(TOOLS, link, 'junction');
    expect(isStarted(join(link, 'gate.mjs'), file)).toBe(true);
    expect(isStarted(file, file)).toBe(true);
    expect(isStarted(join(TOOLS, 'gateKeys.mjs'), file)).toBe(false);
    expect(isStarted(join(TOOLS, 'missing.mjs'), file)).toBe(false);
    expect(isStarted(undefined, file)).toBe(false);
  });
});
