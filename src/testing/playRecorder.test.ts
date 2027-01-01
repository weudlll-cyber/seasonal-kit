/**
 * @file   src/testing/playRecorder.test.ts
 * @brief  The game recorder: what a visit writes, how names become stand-ins, what is refused and what is never written (K319).
 *
 * Responsibility: a visit reads each registered screen, replaces real names with "Player N" in the order they are met (the
 *                 same name the same stand-in in every recording of a run), writes `recordings/<screen>@<window>-<hash>.json`
 *                 once for each content of a screen in a window, writes nothing where a screen is not shown or nothing is
 *                 registered; a secret or a wrong shape is refused by path without its value, nothing of it is written, and
 *                 `assertClean` says so once the match is over. `standIns` is the name table (whole words, longest first).
 *                 The page is a stand-in: the readers are the game's and here return what the page would. A real match is
 *                 showcase/benchRecorder.spec.ts.
 * Depends on:     vitest, ./playRecorder, ./recording; node:fs, node:os, node:path
 * Source:         new in the kit (K319).
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createRecorder, type RecordedScreen, type ScreenRecorder } from './playRecorder.js';
import { parseRecording, standIns } from './recording.js';

const page = {} as Page;
let folder = '';
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sk-recorder-'));
});
afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

const files = (): string[] =>
  existsSync(join(folder, 'recordings')) ? readdirSync(join(folder, 'recordings')).sort() : [];
const read = (file: string): string => readFileSync(join(folder, 'recordings', file), 'utf8');

// A game whose screens show what `shown` says now.
function game(
  shown: () => Record<string, RecordedScreen>,
  names: readonly string[] = [],
): ScreenRecorder {
  const reader = (name: string) => () => Promise.resolve(shown()[name]);
  return {
    screens: { lobby: reader('lobby'), round: reader('round') },
    names: () => Promise.resolve(names),
  };
}

describe('a visit', () => {
  it('writes the screens that are shown, as the bench reads them, and none that are not', async () => {
    const recorder = createRecorder(
      folder,
      game(() => ({ lobby: { props: { rows: 3 } } })),
    );
    await recorder.visit(page, '1280x630 @1.5');
    const [only, ...rest] = files();
    expect(rest).toEqual([]);
    expect(only).toMatch(/^lobby@1280x630__1.5-[0-9a-f]{12}\.json$/);
    expect(parseRecording(JSON.parse(read(only ?? '')))).toEqual({
      version: 1,
      screen: 'lobby',
      props: { rows: 3 },
      state: {},
    });
    expect(recorder.written()).toEqual([only]);
  });

  it('writes one file for one content in one window, and another for another content or window', async () => {
    let rows = 3;
    const recorder = createRecorder(
      folder,
      game(() => ({ lobby: { props: { rows } } })),
    );
    await recorder.visit(page, 'a');
    await recorder.visit(page, 'a');
    expect(files()).toHaveLength(1);
    rows = 4;
    await recorder.visit(page, 'a');
    await recorder.visit(page, 'b');
    expect(files()).toHaveLength(3);
  });
});

describe('the names in a recording', () => {
  it('replaces real names with stand-ins in the order they are met, the same name the same stand-in', async () => {
    const recorder = createRecorder(
      folder,
      game(
        () => ({
          round: { props: { title: 'Ann Lee wins' }, state: { seats: ['Bo', 'Ann Lee'] } },
        }),
        ['Ann Lee', 'Bo'],
      ),
    );
    await recorder.visit(page, 'w');
    const text = read(files()[0] ?? '');
    expect(text).not.toContain('Ann Lee');
    expect(text).not.toContain('Bo"');
    expect(JSON.parse(text)).toMatchObject({
      props: { title: 'Player 1 wins' },
      state: { seats: ['Player 2', 'Player 1'] },
    });
  });

  it('writes no folder where the game registers nothing or no screen is shown', async () => {
    await createRecorder(folder, { screens: {} }).visit(page, 'w');
    await createRecorder(
      folder,
      game(() => ({})),
    ).visit(page, 'w');
    expect(existsSync(join(folder, 'recordings'))).toBe(false);
  });
});

describe('what is refused', () => {
  it('writes nothing of a screen that holds a secret, names its path and never the value, once the match is over', async () => {
    const value = 'hunter2-not-printed';
    const recorder = createRecorder(
      folder,
      game(() => ({
        lobby: { props: { ok: 1 } },
        round: { props: {}, state: { password: value } },
      })),
    );
    await recorder.visit(page, 'w');
    // The good screen is written; the refused one is not, and the run is not stopped at the visit.
    expect(files().map((f) => f.split('@')[0])).toEqual(['lobby']);
    let said = '';
    try {
      recorder.assertClean();
    } catch (error) {
      said = String(error);
    }
    expect(said).toContain('1 recording(s) refused, none written');
    expect(said).toContain('round in w: state.password: the name says it holds a secret');
    expect(said).not.toContain(value);
  });

  it('writes a screen whose key the game named as no secret, and still refuses the others (K353)', async () => {
    const shown = (): Record<string, RecordedScreen> => ({
      round: { props: { secretMode: 'duel' }, state: { password: 'x' } },
      lobby: { props: { secretMode: 'duel' } },
    });
    const recorder = createRecorder(folder, {
      ...game(shown),
      notSecret: [{ key: 'secretMode', reason: 'the name of a game mode' }],
    });
    await recorder.visit(page, 'w');
    expect(files().map((f) => f.split('@')[0])).toEqual(['lobby']);
    expect(() => {
      recorder.assertClean();
    }).toThrow('round in w: state.password');
  });

  it('is clean where nothing was refused', async () => {
    const recorder = createRecorder(
      folder,
      game(() => ({ lobby: { props: {} } })),
    );
    await recorder.visit(page, 'w');
    expect(() => {
      recorder.assertClean();
    }).not.toThrow();
  });
});

describe('standIns', () => {
  it('give a stand-in in the order the names are first met, for the life of the table', () => {
    const table = standIns();
    table.meet(['Cy', 'Di']);
    table.meet(['Ed', 'Cy']);
    expect(table.replace({ a: 'Cy, Di and Ed' })).toEqual({ a: 'Player 1, Player 2 and Player 3' });
  });

  it('replace whole words only, the longest name first, in nested values and not in numbers or keys', () => {
    const table = standIns();
    table.meet(['Al', 'Al Day']);
    expect(table.replace({ Al: ['Also Al Day', 'Al'], n: 1, ok: true, none: null })).toEqual({
      Al: ['Also Player 2', 'Player 1'],
      n: 1,
      ok: true,
      none: null,
    });
  });

  it('keep a name with a pattern character as the text it is, and skip an empty one', () => {
    const table = standIns();
    table.meet(['a.b', '  ', '']);
    expect(table.replace('a.b axb')).toBe('Player 1 axb');
  });

  it('leave a value alone where no name has been met', () => {
    const value = { x: 'Ann' };
    expect(standIns().replace(value)).toBe(value);
  });
});
