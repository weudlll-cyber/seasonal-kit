/**
 * @file   src/testing/compareBase.ts
 * @brief  What `sk-compare` puts into the temporary base clone so the base needs no capture test of
 *         its own: the game's capture files and the new kit's testing module (v0.52.1, K140).
 *
 * Responsibility: on a game's first adoption of the compare tool its base (the old state) has no
 *                 capture test and may sit on a kit that has no `captureScreens` at all.
 *                 - `captureFiles(run, capture, repo)`: what is copied, the `--capture` paths, or the
 *                   spec file the `--run` command names (a `*.spec.*` or `*.test.*` path) with the
 *                   Playwright config that run uses (`--config`, else the nearest
 *                   `playwright.config.*` up from the spec; since v0.53.0) when there are none;
 *                   where there is nothing to copy `requireCapture` refuses the run before
 *                   anything is cloned (since v0.58.0, SC-N42; it ran as it was before);
 *                 - `copyCapture(repo, clone, files)`: copies each file or folder from the working
 *                   tree (the adoption) into the same place in the clone; a path outside the
 *                   repository, or one that is not there, is an error. The game's own config goes
 *                   with it when it is named (`--capture tests/capture.spec.ts,playwright.config.ts`);
 *                 - `overlayTesting(clone, repo)`: the base run resolves `@seasonal/kit/testing`
 *                   from the adoption tree's kit: the new kit's `dist` is copied to
 *                   `dist-compare` inside the clone's installed kit, and its `dist/testing/index.js`
 *                   becomes one line that re-exports from there. Only the testing entry is the
 *                   new kit's; the game's own pages, CSS and server in the clone stay the old
 *                   kit's, which is what is compared. The old file is deleted before the new one is
 *                   written, never written into: a package manager may have hard-linked it to its
 *                   store, which must not change; a kit that lies outside the clone (a store
 *                   shared between projects) is refused, never written.
 *                 The limit: the base must still build and serve the same screens as the adoption's
 *                 capture test opens; a screen the base cannot open is "not comparable".
 * Depends on:     ./compareScript, node:fs, node:path
 * Source:         new in the kit (K140, v0.52.1); Seasonal Bingo Royale and Seasonal Cases needed
 *                 scratch scripts for exactly this on their first compare.
 */
import { cpSync, existsSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

import { adoptionRun } from './compareScript.js';

const SPEC = /[^\s"']+\.(?:spec|test)\.[cm]?[jt]sx?/;
const CONFIG_FLAG = /(?:--config[=\s]|-c\s)\s*["']?([^\s"']+)/;
const CONFIG_NAMES = ['ts', 'js', 'mjs', 'cjs'].map((ext) => `playwright.config.${ext}`);

// The config the run uses (since v0.53.0): the file `--config`/`-c` names, else the nearest
// `playwright.config.*` from the spec's folder up to the repository's root.
function configOf(run: string, spec: string, repo: string): string[] {
  const flag = CONFIG_FLAG.exec(run)?.[1];
  if (flag !== undefined) return existsSync(join(repo, flag)) ? [flag] : [];
  for (let dir = dirname(spec); ; dir = dirname(dir)) {
    const found = CONFIG_NAMES.map((name) => join(dir, name)).find((f) =>
      existsSync(join(repo, f)),
    );
    if (found !== undefined) return [found];
    if (dir === '.' || dir === dirname(dir)) return [];
  }
}

// What to copy: the named paths, else the spec file the run command names with the config that
// run uses, else nothing (a run command that names no spec file is the game's own script, which
// the base has).
export function captureFiles(run: string, capture: string | undefined, repo: string): string[] {
  const named = (capture ?? '')
    .split(',')
    .map((path) => path.trim())
    .filter((path) => path !== '');
  if (named.length > 0) return named;
  const spec = SPEC.exec(run)?.[0];
  return spec === undefined ? [] : [spec, ...configOf(run, spec, repo)];
}

// A run that names no spec file (directly or in its package script's body) and comes without
// `--capture` copies nothing into the base: a filter by name (`--project=screens compare`) would
// then run the base's whole project and end with no captures (Seasonal Cases SC-N42). Refused
// before anything is cloned (since v0.58.0).
export function requireCapture(run: string, capture: string | undefined, repo: string): void {
  if (captureFiles(adoptionRun(run, repo), capture, repo).length > 0) return;
  throw new Error(
    '--run names no spec file and --capture is not given, so nothing would be copied into the base: ' +
      'name the capture spec file in --run (a path ending .spec.ts or .test.ts), or pass --capture <files>',
  );
}

// A path of the repository, relative to it; never outside it.
function inside(repo: string, path: string): string {
  const full = resolve(repo, path);
  const from = relative(resolve(repo), full);
  if (isAbsolute(path) || from === '' || from.startsWith('..') || isAbsolute(from)) {
    throw new Error(`--capture ${path} is not a path inside the repository`);
  }
  return from;
}

export function copyCapture(repo: string, clone: string, files: readonly string[]): string[] {
  const copied: string[] = [];
  for (const file of files) {
    const from = inside(repo, file);
    if (!existsSync(join(repo, from)))
      throw new Error(`--capture ${file} is not in the working tree`);
    const to = join(clone, from);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(join(repo, from), to, { recursive: true });
    copied.push(from);
  }
  return copied;
}

const KIT = join('node_modules', '@seasonal', 'kit');
// The folder of the fresh testing build inside the old kit, and the name its one entry re-exports.
const SIDE = 'dist-compare';

export function overlayTesting(clone: string, repo: string): void {
  const [fresh, old] = [join(repo, KIT, 'dist'), join(clone, KIT)];
  if (!existsSync(join(fresh, 'testing', 'index.js'))) {
    throw new Error(
      'the adoption tree has no installed kit with a testing entry: install it first',
    );
  }
  if (!existsSync(old)) throw new Error('the base has no installed kit: build the base first');
  // A kit the package manager shares between projects (a link out of the clone) is never written.
  if (relative(realpathSync(clone), realpathSync(old)).startsWith('..')) {
    throw new Error("the base's installed kit lies outside the clone: it is not changed");
  }
  const side = join(old, SIDE);
  rmSync(side, { recursive: true, force: true });
  cpSync(fresh, side, { recursive: true });
  const entry = join(old, 'dist', 'testing', 'index.js');
  // Deleted first: the old file may be a hard link into a package store.
  rmSync(entry, { force: true });
  mkdirSync(dirname(entry), { recursive: true });
  writeFileSync(entry, `export * from '../../${SIDE}/testing/index.js';\n`);
}
