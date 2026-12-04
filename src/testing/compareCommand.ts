/**
 * @file   src/testing/compareCommand.ts
 * @brief  The command `sk-compare`: before/after images of a game's screens for a kit adoption, and
 *         their complete removal (K140).
 *
 * Responsibility: `runCompare(argv, deps)` is the command.
 *                 `sk-compare --game <slug> --run "<command>" [--build "<command>"] [--base <ref>]
 *                 [--repo <folder>] [--capture <files>]`: reads the new kit's version from the game's working tree (the
 *                 adoption branch), deletes the game's previous comparison, makes a plain temporary
 *                 clone of the game's own repository at `--base` (default `origin/master`; no git
 *                 worktree), builds and runs the capture in the clone (old kit) and in the working
 *                 tree (new kit), compares the two (./compareRun), deletes the clone, and says the
 *                 folder and the changed screens. `--run` is the game's own capture command, the
 *                 browser test that calls `captureScreens` with the folder in `SK_COMPARE_OUT`
 *                 (`SK_COMPARE_SIDE` says old or new); it runs on the game's stand-in and test
 *                 database as its other browser tests do (K125, K127): the tool opens no database
 *                 itself and stops only the processes it started. `sk-compare --clean <game>`
 *                 deletes the game's comparison folder (and `SeasonalCompare` when empty) and
 *                 the clone, says each, and ends non-zero naming whatever it could not delete. A run
 *                 that fails deletes what it made.
 * Depends on:     ./compareFolder, ./compareRun; node:child_process, node:fs, node:util
 * Source:         new in the kit (K140); the folder pattern is the backup standard's (K133).
 */
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import {
  checkedGame,
  cleanClone,
  cleanGame,
  cloneFolder,
  defaultPlaces,
  freshFolder,
  within,
  type Places,
} from './compareFolder.js';
import { captureFiles, copyCapture, overlayTesting } from './compareBase.js';
import { compareCaptures } from './compareRun.js';

export const compareUsage = `usage: sk-compare --game <game> --run "<capture command>" [--build "<build command>"]
                  [--base origin/master] [--repo .] [--capture <files>]
       sk-compare --clean <game>
  --game   the game's name (letters, digits and "-")
  --run    the game's capture command: its browser test that calls captureScreens with the
           folder in SK_COMPARE_OUT. It runs in the base clone (old kit), then in the working
           tree (new kit), on the game's stand-in and test database, never its dev database.
  --build  what builds the game (and installs its kit) before each capture; optional
  --base   the git ref of the old state (default origin/master); the working tree is the adoption
  --capture the capture test file(s) and config, comma separated, copied from the working tree into
           the base clone, which needs no capture test of its own; the base then takes
           captureScreens from the working tree's kit (default: the spec file --run names)
  --repo   the game's repository (default: here)
  --clean  delete that game's comparison folder, SeasonalCompare when it is then empty, and the
           temporary clone; says what it deleted and ends non-zero naming what is left
The images exist until the adoption is merged; run --clean after the merge.`;

export interface Deps {
  readonly places: Places;
  // Runs a shell command in a folder with extra environment; the exit code.
  readonly exec: (
    command: string,
    cwd: string,
    env: Readonly<Record<string, string>>,
  ) => Promise<number>;
  // Runs git; its output, or throws with the reason.
  readonly git: (args: readonly string[], cwd: string) => string;
  readonly say: (line: string) => void;
}

const OPTIONS = {
  game: { type: 'string' },
  run: { type: 'string' },
  build: { type: 'string' },
  base: { type: 'string', default: 'origin/master' },
  repo: { type: 'string', default: '.' },
  capture: { type: 'string' },
  clean: { type: 'string' },
  help: { type: 'boolean' },
} as const;

// The kit version a game's working tree has installed: what the adoption brings.
export function kitVersionOf(repo: string): string {
  const file = join(repo, 'node_modules', '@seasonal', 'kit', 'package.json');
  if (!existsSync(file)) return 'unknown';
  return (JSON.parse(readFileSync(file, 'utf8')) as { version?: string }).version ?? 'unknown';
}

function clean(game: string, deps: Deps): number {
  const { deleted, left } = cleanGame(deps.places, game);
  for (const path of deleted) deps.say(`deleted ${path}`);
  if (deleted.length === 0 && left.length === 0) deps.say('nothing to delete');
  for (const problem of left) deps.say(`NOT deleted ${problem}`);
  return left.length > 0 ? 1 : 0;
}

// One command of the run, in a folder, for one side (old or new) writing its pictures to the folder `out`.
interface Step {
  readonly what: string;
  readonly command: string;
  readonly cwd: string;
  readonly side: string;
  readonly out: string;
}

async function step(deps: Deps, s: Step): Promise<void> {
  deps.say(`${s.what}: ${s.command}`);
  const env = { SK_COMPARE_OUT: s.out, SK_COMPARE_SIDE: s.side };
  const code = await deps.exec(s.command, s.cwd, env);
  if (code !== 0) throw new Error(`${s.what} ended with ${String(code)}`);
}

interface Job {
  readonly game: string;
  readonly run: string;
  readonly build: string | undefined;
  readonly base: string;
  readonly repo: string;
  readonly capture: string | undefined;
}

// A plain temporary clone at the base ref, outside the repository (no git worktree).
function cloneBase(deps: Deps, job: Job): string {
  const dir = cloneFolder(deps.places, job.game);
  const sha = deps.git(['rev-parse', '--verify', `${job.base}^{commit}`], job.repo).trim();
  mkdirSync(deps.places.cloneRoot, { recursive: true });
  deps.git(['clone', '--no-checkout', '--no-hardlinks', job.repo, dir], job.repo);
  // The clone holds the repository's branches; its remote-tracking refs come in beside them.
  deps.git(['fetch', job.repo, '+refs/remotes/*:refs/remotes/source/*'], dir);
  deps.git(['checkout', '--detach', sha], dir);
  return dir;
}

async function capture(deps: Deps, job: Job, folder: string): Promise<void> {
  // The capture test and config the base needs, taken from the adoption (since v0.52.1).
  const files = captureFiles(job.run, job.capture);
  const dir = cloneBase(deps, job);
  if (files.length > 0) {
    deps.say(`copied into the base: ${copyCapture(job.repo, dir, files).join(', ')}`);
  }
  for (const [side, where] of [
    ['old', dir],
    ['new', job.repo],
  ] as const) {
    const out = within(folder, side);
    const at = { cwd: where, side, out };
    if (job.build !== undefined) {
      await step(deps, { ...at, what: `build (${side})`, command: job.build });
    }
    // The base takes captureScreens from the adoption's kit, once its own is installed.
    if (side === 'old' && files.length > 0) overlayTesting(dir, job.repo);
    await step(deps, { ...at, what: `capture (${side})`, command: job.run });
  }
}

async function compare(deps: Deps, job: Job): Promise<number> {
  const kit = kitVersionOf(job.repo);
  const folder = freshFolder(deps.places, job.game, kit);
  try {
    await capture(deps, job, folder);
    const result = compareCaptures(within(folder, 'old'), within(folder, 'new'), folder, {
      game: job.game,
      kit,
      base: job.base,
    });
    deps.say(`Comparison folder: ${folder}`);
    deps.say(
      `Changed screens: ${String(result.changed.length)} (not comparable: ${String(result.notComparable.length)}, unchanged: ${String(result.unchanged.length)})`,
    );
    for (const v of result.changed) deps.say(`  ${v.screen} @ ${v.size}`);
    deps.say(`Open ${join(folder, 'index.md')}. Do not release before the owner has looked.`);
    deps.say(`After the merge: sk-compare --clean ${job.game}`);
    return 0;
  } catch (error) {
    // What a failed run made is deleted: no half a comparison lies about.
    cleanGame(deps.places, job.game);
    throw error;
  } finally {
    cleanClone(deps.places, job.game);
  }
}

export async function runCompare(argv: readonly string[], deps: Deps): Promise<number> {
  try {
    const { values } = parseArgs({ args: [...argv], options: OPTIONS });
    if (values.help === true) {
      deps.say(compareUsage);
      return 0;
    }
    if (values.clean !== undefined) return clean(checkedGame(values.clean), deps);
    const [game, run] = [checkedGame(values.game ?? ''), values.run ?? ''];
    if (run === '') throw new Error('--run is the game’s capture command');
    return await compare(deps, {
      game,
      run,
      build: values.build,
      base: values.base,
      capture: values.capture,
      repo: resolve(values.repo),
    });
  } catch (error) {
    deps.say(`compare: ${error instanceof Error ? error.message : String(error)}`);
    deps.say(compareUsage);
    return 1;
  }
}

// The processes this tool started, so a stop ends those and no others.
const started = new Set<ChildProcess>();

// A shell command is a tree (the shell, then what it runs): the whole tree is stopped, never more.
function killTree(child: ChildProcess): void {
  const pid = child.pid;
  if (pid === undefined) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    // Started as a group of its own (below), so the group is the tree.
    process.kill(-pid, 'SIGTERM');
  }
}

export function stopStarted(): void {
  for (const child of started) killTree(child);
  started.clear();
}

export function realDeps(say: (line: string) => void): Deps {
  return {
    places: defaultPlaces(),
    say,
    git: (args, cwd) => {
      const done = spawnSync('git', [...args], { cwd, encoding: 'utf8' });
      if (done.status !== 0) {
        throw new Error(
          `git ${args[0] ?? ''} failed: ${(done.stderr || done.error?.message || '').split('\n')[0] ?? ''}`,
        );
      }
      return done.stdout;
    },
    exec: (command, cwd, env) =>
      new Promise((done) => {
        const child = spawn(command, {
          cwd,
          env: { ...process.env, ...env },
          shell: true,
          stdio: 'inherit',
          detached: process.platform !== 'win32',
        });
        started.add(child);
        child.on('close', (code) => {
          started.delete(child);
          done(code ?? 1);
        });
        child.on('error', () => {
          started.delete(child);
          done(1);
        });
      }),
  };
}
