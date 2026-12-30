/**
 * @file   src/testing/gameConfig.ts
 * @brief  A game's own fixed preview port and folder on the machine, so that two sessions never
 *         collide (owner rule of 2026-12-14, K178); sk-play and sk-compare read it. Its port is the
 *         game server under test; sk-preview is a second server and takes its own by --port.
 *
 * Responsibility: `gameConfig(repo)` reads `"seasonalKit": { "game", "port", "folder" }` from the
 *                 game's package.json and refuses a game that has none: there is no shared default
 *                 port or folder. `folder` is relative to the user's home on Windows and to the temp
 *                 folder elsewhere, or absolute. The variable `SK_GAME_CONFIG` (JSON) takes its
 *                 place where the package.json cannot hold it (sk-compare's clone of the old
 *                 state). `SK_PLAY_PORT` (K316) replaces the port of either: one run on a port of
 *                 its own where the fixed one is taken, read by the game's server and the match
 *                 alike, the config's port the default. `baseUrlOf` is the address sk-play measures: the config's port, and a
 *                 play spec that opens another port is refused.
 * Depends on:     node:fs, node:os, node:path
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';
import { homedir, platform, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export interface GameConfig {
  readonly game: string;
  readonly port: number;
  // Absolute, once read.
  readonly folder: string;
}

export const CONFIG_ENV = 'SK_GAME_CONFIG';

// A game's name: lower-case letters, digits and "-" (it names a folder, so nothing else passes).
export const GAME_NAME = /^[a-z0-9-]+$/;

const HOW = '"seasonalKit": { "game": "<name>", "port": <number>, "folder": "<its own folder>" }';

const PORT_ENV = 'SK_PLAY_PORT';

// The port a run asks for by `SK_PLAY_PORT` (K316): the game's server and the match both read it here,
// so they cannot differ; unset or empty, the config's own port is the default.
function portAsked(): number | undefined {
  const asked = process.env[PORT_ENV];
  if (asked === undefined || asked === '') return undefined;
  const port = Number(asked);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${PORT_ENV} is "${asked}": a port is a whole number from 1 to 65535`);
  }
  return port;
}

// The raw entry as a checked config, its folder absolute.
function checked(raw: unknown, where: string): GameConfig {
  const { game, port, folder } = (raw ?? {}) as Partial<Record<keyof GameConfig, unknown>>;
  if (
    typeof game !== 'string' ||
    !GAME_NAME.test(game) ||
    typeof port !== 'number' ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    typeof folder !== 'string' ||
    folder === ''
  ) {
    throw new Error(`${where} needs ${HOW} (docs/HANDBOOK.md "Ports and folders of a game")`);
  }
  const home = platform() === 'win32' ? homedir() : tmpdir();
  return { game, port: portAsked() ?? port, folder: resolve(home, folder) };
}

export function gameConfig(repo: string = process.cwd()): GameConfig {
  const given = process.env[CONFIG_ENV];
  if (given !== undefined && given !== '') return checked(JSON.parse(given), CONFIG_ENV);
  const file = join(repo, 'package.json');
  const pkg = JSON.parse(readFileSync(file, 'utf8')) as { seasonalKit?: unknown };
  return checked(pkg.seasonalKit, file);
}

export function baseUrlOf(config: GameConfig, asked: string | undefined): string {
  const own = `http://127.0.0.1:${String(config.port)}`;
  if (asked === undefined || asked === '') return own;
  if (new URL(asked).port !== String(config.port)) {
    throw new Error(
      `the play spec opens ${asked}, but ${config.game}'s fixed port is ${String(config.port)}`,
    );
  }
  return asked;
}
