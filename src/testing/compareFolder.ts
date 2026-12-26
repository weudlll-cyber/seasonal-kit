/**
 * @file   src/testing/compareFolder.ts
 * @brief  Where a comparison lives, and its removal (K140): the one folder on the owner's PC, the
 *         temporary clone, and `--clean`.
 *
 * Responsibility: the comparison of a game is `<root>/<game>/<kit version>/`, with `<root>` =
 *                 `--root`, else `SK_COMPARE_ROOT`, else `<the game's folder>-compare` from the
 *                 game's config (`placesFor`, ./gameConfig; no shared default since v0.63.1). It is
 *                 outside every repository and is never committed or uploaded. The base ref's temporary clone is
 *                 `<temp>/SeasonalCompareClone/<game>`. `freshFolder` first deletes the previous
 *                 comparison of the same game (and a clone that was left), so at most one exists
 *                 per game, but only what sk-compare made: version folders with a `.sk-compare`
 *                 marker (version and date), never a file of the game's own (`cleanMade`); `cleanGame` deletes the game's folder, the root when it is then empty,
 *                 and the clone, and says what it deleted and what it could not. A game's name is
 *                 letters, digits and "-"; every path is checked to lie inside its root before
 *                 anything is written or deleted, so nothing leaves the tool's own folders.
 * Depends on:     ./gameConfig, node:fs, node:os, node:path
 * Source:         new in the kit (K140).
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

import { GAME_NAME, gameConfig } from './gameConfig.js';

// The file sk-compare writes into every version folder it makes: one line, version and date. Exported as
// a test seam: the tests write and read the marker to set up and check a folder.
export const MARKER = '.sk-compare';

export interface Places {
  // `SeasonalCompare`, and the folder the clone lives under.
  readonly root: string;
  readonly cloneRoot: string;
}

// Another root for the comparisons (`--root`, else `SK_COMPARE_ROOT`; since v0.58.0). Exported as a test
// seam: compareFolder.test.ts checks the root alone, with no environment and no game config.
export function withRoot(places: Places, root: string | undefined): Places {
  return root === undefined || root === '' ? places : { ...places, root: resolve(root) };
}

// No shared default folder (since v0.63.1): `root` is '' until `--root`, `SK_COMPARE_ROOT` or the
// game's config names one (`placesFor`).
export function defaultPlaces(): Places {
  return withRoot(
    { root: '', cloneRoot: join(tmpdir(), 'SeasonalCompareClone') },
    process.env['SK_COMPARE_ROOT'],
  );
}

// The places of one game's comparison: `--root`, else the root already set (`SK_COMPARE_ROOT`), else
// `<the game's folder>-compare`, beside sk-play's.
export function placesFor(places: Places, root: string | undefined, repo: string): Places {
  const named = withRoot(places, root);
  return named.root !== '' ? named : { ...named, root: `${gameConfig(repo).folder}-compare` };
}

export function checkedGame(game: string): string {
  if (!GAME_NAME.test(game)) throw new Error('the game is its name: letters, digits and "-"');
  return game;
}

// A path under `root`, or an error: nothing is written or deleted outside the tool's folders.
export function within(root: string, ...parts: string[]): string {
  const made = resolve(root, ...parts);
  if (made !== resolve(root) && !made.startsWith(resolve(root) + sep)) {
    throw new Error(`${made} is outside ${root}`);
  }
  return made;
}

const gameFolder = (places: Places, game: string): string => within(places.root, checkedGame(game));

export const cloneFolder = (places: Places, game: string): string =>
  within(places.cloneRoot, checkedGame(game));

export interface Deleted {
  readonly deleted: readonly string[];
  // What could not be deleted, each with the reason.
  readonly left: readonly string[];
}

// What the helpers below fill in; the public functions hand it back as `Deleted`.
interface Report {
  deleted: string[];
  left: string[];
}

const newReport = (): Report => ({ deleted: [], left: [] });

// Deletes a folder, and says what became of it: nothing to delete is nothing said.
function remove(path: string, report: Report): void {
  if (!existsSync(path)) return;
  try {
    rmSync(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch (error) {
    report.left.push(`${path}: ${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  if (existsSync(path)) report.left.push(`${path}: still there`);
  else report.deleted.push(path);
}

// A folder that is empty is removed with its place in the list; a full one stays.
function removeIfEmpty(path: string, report: Report): void {
  if (existsSync(path) && readdirSync(path).length === 0) remove(path, report);
}

// The temporary clone and its place when empty: what a finished run no longer needs.
function cleanCloneInto(places: Places, game: string, report: Report): void {
  remove(cloneFolder(places, game), report);
  removeIfEmpty(resolve(places.cloneRoot), report);
}

export function cleanGame(places: Places, game: string): Deleted {
  const report = newReport();
  remove(gameFolder(places, game), report);
  removeIfEmpty(resolve(places.root), report);
  cleanCloneInto(places, game, report);
  return report;
}

// Only the temporary clone (and its place when empty): what a finished run no longer needs.
export function cleanClone(places: Places, game: string): Deleted {
  const report = newReport();
  cleanCloneInto(places, game, report);
  return report;
}

// Only what sk-compare made: the version folders of the game that carry the marker, and the
// game's folder and the root when that leaves them empty. A file or folder of the game's own in
// there stays (since v0.58.0); `--clean`, being explicit, still deletes the whole game folder.
export function cleanMade(places: Places, game: string): Deleted {
  const report = newReport();
  const dir = gameFolder(places, game);
  const made = existsSync(dir)
    ? readdirSync(dir).filter((name) => existsSync(join(dir, name, MARKER)))
    : [];
  for (const name of made) remove(join(dir, name), report);
  removeIfEmpty(dir, report);
  removeIfEmpty(resolve(places.root), report);
  cleanCloneInto(places, game, report);
  return report;
}

// The folder for a new comparison: the previous one of the game is deleted first (and so is a
// clone that was left); what cannot be deleted stops the run, so two never exist at once.
export function freshFolder(places: Places, game: string, kitVersion: string): string {
  const { left } = cleanMade(places, game);
  if (left.length > 0) {
    throw new Error(`the previous comparison could not be deleted: ${left.join('; ')}`);
  }
  const folder = within(
    places.root,
    checkedGame(game),
    kitVersion.replace(/[^0-9A-Za-z.+-]/g, '_'),
  );
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, MARKER), `${kitVersion} ${new Date().toISOString().slice(0, 10)}\n`);
  return folder;
}
