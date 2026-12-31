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
 *                 tree (new kit), compares the two takes (./compareTakes: `verdict.md`), deletes the clone, and says the
 *                 folder and the changed screens. `--run` is the game's own capture command, the
 *                 browser test that calls `captureScreens` with the folder in `SK_COMPARE_OUT`
 *                 (`SK_COMPARE_SIDE` says old or new); it runs on the game's stand-in and test
 *                 database as its other browser tests do (K125, K127): the tool opens no database
 *                 itself and stops only the processes it started. `sk-compare --clean <game>`
 *                 deletes the game's comparison folder (and `SeasonalCompare` when empty) and
 *                 the clone, says each, and ends non-zero naming whatever it could not delete. A run
 *                 that fails deletes what it made.
 *                 Since v0.53.0 the base clone is installed from its lockfile (`--install` replaces
 *                 that) and a `--run` script the base lacks runs there as the adoption's script body
 *                 (./compareScript); the capture files carry the Playwright config (./compareBase).
 * Depends on:     ./compareFolder, ./compareTakes, ./compareBase, ./compareScript, ./gameConfig; node:child_process, node:fs, node:util
 * Source:         new in the kit (K140); the folder pattern is the backup standard's (K133).
 */
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import {
  checkedGame,
  cleanClone,
  cleanGame,
  cleanMade,
  cloneFolder,
  freshFolder,
  placesFor,
  within,
  type Places,
} from './compareFolder.js';
import { CONFIG_ENV, gameConfig } from './gameConfig.js';
import { captureFiles, copyCapture, overlayTesting, requireCapture } from './compareBase.js';
import { compareTakes } from './compareTakes.js';
import { baseEnv, baseRun, installCommand } from './compareScript.js';

export const compareUsage = `usage: sk-compare --game <game> --run "<capture command>" [--build "<build command>"]
                  [--base origin/master] [--repo .] [--capture <files>] [--install "<command>"]
                  [--root <folder>]
       sk-compare --clean <game> [--root <folder>]
  --game   the game's name (letters, digits and "-")
  --run    the game's capture command: its browser test that calls captureScreens with the
           folder in SK_COMPARE_OUT. It runs in the base clone (old kit), then in the working
           tree (new kit), on the game's stand-in and test database, never its dev database.
           A package script the base does not have yet ("pnpm compare") runs there as the
           working tree's script body.
  --install the base clone's install, before --build (default: its lockfile's package manager,
           frozen lockfile, --ignore-scripts; no lockfile, no install)
  --build  what builds the game before each capture; optional
  --base   the git ref of the old state (default origin/master); the working tree is the adoption
  --capture the capture test file(s) and config, comma separated, copied from the working tree into
           the base clone, which needs no capture test of its own; the base then takes
           captureScreens from the working tree's kit (default: the spec file --run names and the
           Playwright config it uses). A --run that names no spec file needs --capture: without
           either the run is refused before anything is cloned
  --root   the folder that holds the comparisons (else the variable SK_COMPARE_ROOT, else
           "<the game's folder>-compare" from "seasonalKit" in the game's package.json)
  --repo   the game's repository (default: here)
  --clean  delete that game's whole comparison folder (also what is not the tool's own, since the
           command is explicit), the root when it is then empty, and the temporary clone; says what
           it deleted and ends non-zero naming what is left. A new run deletes only what the tool
           made: version folders with a .sk-compare marker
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

// Also read by ./compareCli's signal handler, so the command line has one list of options.
export const OPTIONS = {
  game: { type: 'string' },
  run: { type: 'string' },
  build: { type: 'string' },
  base: { type: 'string', default: 'origin/master' },
  repo: { type: 'string', default: '.' },
  capture: { type: 'string' },
  install: { type: 'string' },
  clean: { type: 'string' },
  root: { type: 'string' },
  help: { type: 'boolean' },
} as const;

// The kit version a game's working tree has installed: what the adoption brings. Exported as a test
// seam: compareCommand.test.ts checks the three cases (installed, no package, no folder) on their own.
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
  // Added to the environment of this command (the base's tools on the PATH).
  readonly env?: Readonly<Record<string, string>>;
  // The game's name and config, the same on both sides (K178).
  readonly game: Readonly<Record<string, string>>;
}

async function step(deps: Deps, s: Step): Promise<void> {
  deps.say(`${s.what}: ${s.command}`);
  const env = { SK_COMPARE_OUT: s.out, SK_COMPARE_SIDE: s.side, ...s.game, ...s.env };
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
  readonly install: string | undefined;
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

// What the base clone needs from the adoption: the command it runs and the files it is given.
interface BasePlan {
  readonly command: string;
  readonly env: Readonly<Record<string, string>> | undefined;
  readonly files: readonly string[];
}

function planBase(deps: Deps, job: Job, dir: string): BasePlan {
  // A script the base has not got yet runs there as the adoption's script body (since v0.53.0).
  const base = baseRun(job.run, job.repo, dir);
  if (base.fromAdoption) deps.say(`the base has no such script: it runs ${base.command}`);
  // The capture test and config the base needs, taken from the adoption (since v0.52.1).
  const files = captureFiles(base.command, job.capture, job.repo);
  if (files.length > 0) {
    deps.say(`copied into the base: ${copyCapture(job.repo, dir, files).join(', ')}`);
  }
  return { command: base.command, env: base.fromAdoption ? baseEnv(dir) : undefined, files };
}

// The base clone has no node_modules: its own package manager installs them, then it builds and
// takes captureScreens from the adoption's kit (since v0.53.0 / v0.52.1).
async function prepareBase(
  deps: Deps,
  job: Job,
  at: Omit<Step, 'what' | 'command'>,
  plan: BasePlan,
): Promise<void> {
  const dir = at.cwd;
  const install = job.install ?? installCommand(dir);
  if (install !== undefined && install !== '') {
    await step(deps, { ...at, what: 'install (old)', command: install });
  }
  if (job.build !== undefined) {
    await step(deps, { ...at, what: 'build (old)', command: job.build });
  }
  if (plan.files.length > 0) overlayTesting(dir, job.repo);
}

// The step's environment, where the plan has one.
const envOf = (plan: BasePlan): { env?: Readonly<Record<string, string>> } =>
  plan.env === undefined ? {} : { env: plan.env };

async function capture(deps: Deps, job: Job, folder: string): Promise<void> {
  // Read first: a game without its own port and folder is told before anything is cloned.
  const config = gameConfig(job.repo);
  if (config.game !== job.game) {
    throw new Error(`--game is ${job.game}, the game's config is ${config.game}'s`);
  }
  const game = { [CONFIG_ENV]: JSON.stringify(config), SK_COMPARE_GAME: job.game };
  const dir = cloneBase(deps, job);
  const plan = planBase(deps, job, dir);
  const old = { cwd: dir, side: 'old', out: within(folder, 'old'), game };
  await prepareBase(deps, job, old, plan);
  await step(deps, { ...old, what: 'capture (old)', command: plan.command, ...envOf(plan) });
  const now = { cwd: job.repo, side: 'new', out: within(folder, 'new'), game };
  if (job.build !== undefined) {
    await step(deps, { ...now, what: 'build (new)', command: job.build });
  }
  await step(deps, { ...now, what: 'capture (new)', command: job.run });
}

async function compare(deps: Deps, job: Job): Promise<number> {
  const kit = kitVersionOf(job.repo);
  const folder = freshFolder(deps.places, job.game, kit);
  try {
    await capture(deps, job, folder);
    // The base's take is `old`, the adoption's `new`; the verdict is ./compareTakes'.
    const { results } = compareTakes(
      [
        { label: 'old', dir: within(folder, 'old') },
        { label: 'new', dir: within(folder, 'new') },
      ],
      folder,
    );
    const count = (kind: string): number => results.filter((r) => r.kind === kind).length;
    deps.say(`Comparison folder: ${folder}`);
    deps.say(
      `Changed screens: ${String(count('changed'))} (not comparable: ${String(count('notComparable'))}, unchanged: ${String(count('unchanged'))})`,
    );
    for (const r of results.filter((x) => x.kind === 'changed')) {
      deps.say(`  ${r.screen} @ ${r.size}`);
    }
    deps.say(`Open ${join(folder, 'verdict.md')}. Do not release before the owner has looked.`);
    deps.say(`After the merge: sk-compare --clean ${job.game}`);
    return 0;
  } catch (error) {
    // What a failed run made is deleted: no half a comparison lies about.
    cleanMade(deps.places, job.game);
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
    const repo = resolve(values.repo);
    // `--root` wins over `SK_COMPARE_ROOT`, and both over the game's own folder.
    const inPlace = (): Deps => ({ ...deps, places: placesFor(deps.places, values.root, repo) });
    if (values.clean !== undefined) return clean(checkedGame(values.clean), inPlace());
    const [game, run] = [checkedGame(values.game ?? ''), values.run ?? ''];
    if (run === '') throw new Error('--run is the game’s capture command');
    requireCapture(run, values.capture, repo);
    const { places } = inPlace();
    return await compare(
      { ...deps, places },
      {
        game,
        run,
        build: values.build,
        base: values.base,
        capture: values.capture,
        install: values.install,
        repo,
      },
    );
  } catch (error) {
    deps.say(`compare: ${error instanceof Error ? error.message : String(error)}`);
    deps.say(compareUsage);
    return 1;
  }
}
