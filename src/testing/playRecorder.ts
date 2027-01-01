/**
 * @file   src/testing/playRecorder.ts
 * @brief  The game recorder of the screen bench (K319, BACKLOG 306): a played match leaves a recording of each screen
 *         it showed, so the bench can draw that screen later without playing a match.
 *
 * Responsibility: a game registers, for each screen, a function that reads from the page what the screen needs to render
 *                 (its props and the state of the stores it reads), or says the screen is not shown (`undefined`).
 *                 `createRecorder(folder, registration)` is called by `playMatch` and gives each viewer a `visit` that runs
 *                 at the places the match already looks at the page (the lobby and every change of phase, ./playLoop
 *                 `enter`): no timer, no polling, nothing at all where the game registered no screens. A visit reads each
 *                 screen, replaces the real names with stand-ins (./recording `standIns`: the game's `names` read from the
 *                 page, "Player 1" in the order they are met), checks the result as the bench does (`parseRecording`:
 *                 a secret or an address is refused by path, never printed, and nothing of it is written) and writes
 *                 `recordings/<screen>@<window>-<hash>.json` next to the pictures, once for each content of a screen
 *                 in a window (the hash is of the content, so a screen seen again unchanged is one file). A refusal is
 *                 kept and `assertClean()` throws it when the match is over. A game may also name fields whose values
 *                 are real (`standIn`, K376): they are replaced by stand-ins of the same shape (./recordingStandIn) first.
 * Depends on:     ./recording, ./recordingStandIn; node:crypto, node:fs, node:path; @playwright/test (types)
 * Source:         new in the kit (K319); the format is the bench's (K308).
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import {
  parseRecording,
  RECORDING_VERSION,
  standIns,
  type Json,
  type NotSecret,
} from './recording.js';
import { fieldStandIns, keysOf, type StandInField } from './recordingStandIn.js';

/** What a screen needs to render: the props it is given and what the stores it reads hold. */
export interface RecordedScreen {
  readonly props: { readonly [key: string]: Json };
  readonly state?: { readonly [key: string]: Json };
}

/** Reads one screen from the page; `undefined` where the screen is not shown now. */
export type ScreenReader = (page: Page) => Promise<RecordedScreen | undefined>;

export interface ScreenRecorder {
  /** By the screen's name, the one the game's `ScreenMount` for it is registered under. */
  readonly screens: Readonly<Record<string, ScreenReader>>;
  /** The real names of the people the page shows now, in a fixed order: each becomes "Player N". */
  readonly names?: (page: Page) => Promise<readonly string[]>;
  /** Keys of the game's own that look like a secret but are none, each with its reason (K353). */
  readonly notSecret?: readonly NotSecret[];
  /**
   * Keys of the game's own whose values are real and secret (a seed, a commitment, a result's secret), each with its reason
   * (K376): every value under such a key is replaced by a stand-in of the same shape before anything is checked or
   * written, so the screen that shows it can be recorded. Every other key is checked as before.
   */
  readonly standIn?: readonly StandInField[];
}

export interface Recorder {
  /** Records the screens `page` shows now, for a viewer in `window`. */
  visit(page: Page, window: string): Promise<void>;
  /** The names of the files written so far. */
  readonly written: () => readonly string[];
  /** Throws what a visit refused (a secret, a wrong shape), by path, once the match is over. */
  assertClean(): void;
}

const safe = (text: string): string => text.replace(/[^A-Za-z0-9._-]/g, '_');

export function createRecorder(folder: string, registration: ScreenRecorder): Recorder {
  const table = standIns();
  const fields = fieldStandIns(registration.standIn ?? []);
  // What a named field holds is a stand-in by the time it is checked: its name and value are open, as a key of K353.
  const replaced: readonly NotSecret[] = [...keysOf(registration.standIn ?? [])].map((key) => ({
    key,
    reason: 'replaced by a stand-in',
  }));
  const files = new Set<string>();
  const refused: string[] = [];

  async function readScreen(page: Page, name: string, window: string): Promise<void> {
    const read = registration.screens[name];
    const seen = read === undefined ? undefined : await read(page);
    if (seen === undefined) return;
    const content = fields.replace(table.replace({ props: seen.props, state: seen.state ?? {} }));
    try {
      const recording = parseRecording(
        { version: RECORDING_VERSION, screen: name, ...content },
        `${name} in ${window}`,
        [...(registration.notSecret ?? []), ...replaced],
      );
      const hash = createHash('sha256')
        .update(JSON.stringify(recording))
        .digest('hex')
        .slice(0, 12);
      const file = `${safe(name)}@${safe(window)}-${hash}.json`;
      if (files.has(file)) return;
      mkdirSync(join(folder, 'recordings'), { recursive: true });
      writeFileSync(join(folder, 'recordings', file), `${JSON.stringify(recording, null, 2)}\n`);
      files.add(file);
    } catch (error) {
      refused.push(error instanceof Error ? error.message : String(error));
    }
  }

  return {
    async visit(page, window) {
      table.meet((await registration.names?.(page)) ?? []);
      for (const name of Object.keys(registration.screens)) await readScreen(page, name, window);
    },
    written: () => [...files],
    assertClean() {
      if (refused.length > 0) {
        throw new Error(
          `sk-play: ${String(refused.length)} recording(s) refused, none written: ${refused.join(' | ')}`,
        );
      }
    },
  };
}
