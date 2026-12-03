/**
 * @file   src/testing/compareFolder.ts
 * @brief  Where a comparison lives, and its removal (K140): the one folder on the owner's PC, the
 *         temporary clone, and `--clean`.
 *
 * Responsibility: the comparison of a game is `<root>/<game>/<kit version>/`, with `<root>` =
 *                 `SeasonalCompare` in the user's home on Windows (the pattern of the backup
 *                 standard, K133: `C:\Users\<owner>\SeasonalCompare\<game>\<kit-version>\`) and in the
 *                 system's temp folder elsewhere (CI). It is outside every repository and is never
 *                 committed or uploaded. The base ref's temporary clone is
 *                 `<temp>/SeasonalCompareClone/<game>`. `freshFolder` first deletes the previous
 *                 comparison of the same game (and a clone that was left), so at most one exists
 *                 per game; `cleanGame` deletes the game's folder, the root when it is then empty,
 *                 and the clone, and says what it deleted and what it could not. A game's name is
 *                 letters, digits and "-"; every path is checked to lie inside its root before
 *                 anything is written or deleted, so nothing leaves the tool's own folders.
 * Depends on:     node:fs, node:os, node:path
 * Source:         new in the kit (K140).
 */
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

export interface Places {
  // `SeasonalCompare`, and the folder the clone lives under.
  readonly root: string;
  readonly cloneRoot: string;
}

export function defaultPlaces(): Places {
  const base = platform() === 'win32' ? homedir() : tmpdir();
  return { root: join(base, 'SeasonalCompare'), cloneRoot: join(tmpdir(), 'SeasonalCompareClone') };
}

export function checkedGame(game: string): string {
  if (!/^[a-z0-9-]+$/.test(game)) throw new Error('the game is its name: letters, digits and "-"');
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

export const gameFolder = (places: Places, game: string): string =>
  within(places.root, checkedGame(game));

export const cloneFolder = (places: Places, game: string): string =>
  within(places.cloneRoot, checkedGame(game));

export interface Deleted {
  readonly deleted: readonly string[];
  // What could not be deleted, each with the reason.
  readonly left: readonly string[];
}

// Deletes a folder, and says what became of it: nothing to delete is nothing said.
function remove(path: string, report: { deleted: string[]; left: string[] }): void {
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
function removeIfEmpty(path: string, report: { deleted: string[]; left: string[] }): void {
  if (existsSync(path) && readdirSync(path).length === 0) remove(path, report);
}

export function cleanGame(places: Places, game: string): Deleted {
  const report = { deleted: [] as string[], left: [] as string[] };
  remove(gameFolder(places, game), report);
  removeIfEmpty(resolve(places.root), report);
  remove(cloneFolder(places, game), report);
  removeIfEmpty(resolve(places.cloneRoot), report);
  return report;
}

// Only the temporary clone (and its place when empty): what a finished run no longer needs.
export function cleanClone(places: Places, game: string): Deleted {
  const report = { deleted: [] as string[], left: [] as string[] };
  remove(cloneFolder(places, game), report);
  removeIfEmpty(resolve(places.cloneRoot), report);
  return report;
}

// The folder for a new comparison: the previous one of the game is deleted first (and so is a
// clone that was left); what cannot be deleted stops the run, so two never exist at once.
export function freshFolder(places: Places, game: string, kitVersion: string): string {
  const { left } = cleanGame(places, game);
  if (left.length > 0) {
    throw new Error(`the previous comparison could not be deleted: ${left.join('; ')}`);
  }
  const folder = within(
    places.root,
    checkedGame(game),
    kitVersion.replace(/[^0-9A-Za-z.+-]/g, '_'),
  );
  mkdirSync(folder, { recursive: true });
  return folder;
}
