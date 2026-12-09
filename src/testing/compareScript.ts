/**
 * @file   src/testing/compareScript.ts
 * @brief  What `sk-compare` runs in the base clone besides the capture itself: the clone's install
 *         and the run command on a base that has no such script (v0.53.0, K140).
 *
 * Responsibility: on a game's first adoption the base clone has no `node_modules` and no `compare`
 *                 script, so two things are decided here, both from files, nothing is run:
 *                 - `installCommand(dir)`: the install the clone's own package manager does, from its
 *                   lockfile: `pnpm-lock.yaml` is `pnpm install --frozen-lockfile --ignore-scripts`,
 *                   `package-lock.json` is `npm ci --ignore-scripts`, `yarn.lock` is
 *                   `yarn install --frozen-lockfile --ignore-scripts`, no lockfile is no install
 *                   (`undefined`). Install scripts never run: a build that needs one is named by the
 *                   game with `--install "<command>"`, which replaces this;
 *                 - `baseRun(run, repo, clone)`: where `--run` is `pnpm|npm|yarn [run] <script>` and
 *                   the adoption's `package.json` has that script while the clone's has not, the
 *                   adoption's script body (and the arguments after its name) is what the base runs,
 *                   and says so; any other `--run`, and a script the base has, runs as it is.
 *                 `baseEnv(clone)` is the environment that body needs: the clone's `node_modules/.bin`
 *                 first on the `PATH`, as a package manager's `run` would.
 * Depends on:     node:fs, node:path
 * Source:         new in the kit (K140, v0.53.0); Seasonal Cases (SC-N24) and Seasonal Bingo Royale
 *                 passed `pnpm install && pnpm build` and a scratch script for exactly this.
 */
import { existsSync, readFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';

const LOCKFILES: readonly (readonly [string, string])[] = [
  ['pnpm-lock.yaml', 'pnpm install --frozen-lockfile --ignore-scripts'],
  ['package-lock.json', 'npm ci --ignore-scripts'],
  ['yarn.lock', 'yarn install --frozen-lockfile --ignore-scripts'],
];

export function installCommand(dir: string): string | undefined {
  return LOCKFILES.find(([lock]) => existsSync(join(dir, lock)))?.[1];
}

// The scripts of a folder's package.json (none: none).
function scriptsOf(dir: string): Record<string, string> {
  const file = join(dir, 'package.json');
  if (!existsSync(file)) return {};
  return (
    (JSON.parse(readFileSync(file, 'utf8')) as { scripts?: Record<string, string> }).scripts ?? {}
  );
}

const SCRIPT = /^\s*(?:pnpm|npm|yarn)\s+(?:run\s+)?([A-Za-z0-9:_.-]+)((?:\s.*)?)$/;

// Where `run` is a package script the adoption has (`pnpm compare`): the script's name and its
// body with the arguments after the name.
function adoptionScript(run: string, repo: string): { name: string; command: string } | undefined {
  const match = SCRIPT.exec(run);
  const name = match?.[1];
  const body = name === undefined ? undefined : scriptsOf(repo)[name];
  if (name === undefined || body === undefined) return undefined;
  // Group 2 always takes part (it may be empty), so it is a string whenever the match is.
  return { name, command: `${body}${(match as RegExpExecArray)[2] as string}` };
}

// What `run` comes to in the adoption: a package script's body, else `run` itself.
export const adoptionRun = (run: string, repo: string): string =>
  adoptionScript(run, repo)?.command ?? run;

export function baseRun(
  run: string,
  repo: string,
  clone: string,
): { command: string; fromAdoption: boolean } {
  const script = adoptionScript(run, repo);
  if (script === undefined || scriptsOf(clone)[script.name] !== undefined) {
    return { command: run, fromAdoption: false };
  }
  return { command: script.command, fromAdoption: true };
}

export function baseEnv(clone: string): Record<string, string> {
  // Windows spells it `Path`: the key the environment already has is the one that is replaced.
  const key = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') ?? 'PATH';
  return { [key]: `${join(clone, 'node_modules', '.bin')}${delimiter}${process.env[key] ?? ''}` };
}
