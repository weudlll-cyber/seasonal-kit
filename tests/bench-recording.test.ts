/**
 * @file   tests/bench-recording.test.ts
 * @brief  The screen bench's recordings: what is read, what is refused, and that the checked-in ones say what the live screens do (K308).
 *
 * Responsibility: `parseRecording` reads a version-1 recording and refuses a wrong version, a wrong shape, a value that
 *                 is not JSON and anything that looks like a secret, naming the path and never the value; and the two
 *                 recordings in `showcase/recordings` parse and hold the numbers of the live screens' defaults.
 * Depends on:     src/testing/recording.ts, showcase/bench/benchDefaults.ts, showcase/recordings
 * Source:         new in the kit (K308).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { DEFAULT_COLUMN, DEFAULT_HELD } from '../showcase/bench/benchDefaults.js';
import { parseRecording, RECORDING_VERSION } from '../src/testing/recording.js';

const good = {
  version: 1,
  screen: 'held-list',
  props: { rows: 12, label: 'Player 1' },
  state: { theme: 'dark' },
};
const recordingFile = (name: string): unknown =>
  JSON.parse(readFileSync(`showcase/recordings/${name}.json`, 'utf8'));

describe('parseRecording', () => {
  it('reads a version-1 recording as it is', () => {
    expect(RECORDING_VERSION).toBe(1);
    expect(parseRecording(good)).toEqual(good);
  });

  it('refuses a version it does not read, and says which', () => {
    expect(() => parseRecording({ ...good, version: 2 }, 'r')).toThrow(
      'r: version 2 is not read here, only 1',
    );
    expect(() => parseRecording({ screen: 'a', props: {}, state: {} })).toThrow(
      'version undefined',
    );
  });

  it('refuses a wrong shape: not an object, a missing or extra key, a screen without a name, props that are no object', () => {
    expect(() => parseRecording([])).toThrow('not an object');
    expect(() => parseRecording({ version: 1, screen: 'a', props: {} })).toThrow('lacking: state');
    expect(() => parseRecording({ ...good, note: 'x' })).toThrow('extra: note');
    expect(() => parseRecording({ ...good, screen: '' })).toThrow('screen is not a name');
    expect(() => parseRecording({ ...good, props: [] })).toThrow('props and state are objects');
  });

  it('refuses what is not JSON', () => {
    expect(() => parseRecording({ ...good, props: { n: Number.NaN } })).toThrow(
      'props.n: not a finite number',
    );
    expect(() => parseRecording({ ...good, props: { f: () => 1 } })).toThrow('props.f: not JSON');
  });

  it('refuses what looks like a secret, by path, and never prints the value', () => {
    const cases: [unknown, string][] = [
      [{ password: 'x' }, 'props.password: the name says it holds a secret'],
      [{ nested: [{ sessionId: 'x' }] }, 'props.nested[0].sessionId'],
      [{ who: 'someone@example.org' }, 'props.who: looks like a secret or an address'],
      [{ url: 'https://user:hunter2@example.org/x' }, 'props.url: looks like a secret'],
      [{ key: 'abcdefghijklmnopqrstuvwxyz0123456789ABCD' }, 'props.key: looks like a secret'],
    ];
    for (const [props, path] of cases) {
      let message = '';
      try {
        parseRecording({ ...good, props });
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message, path).toContain(path);
      expect(message).not.toMatch(/hunter2|someone@|abcdefghijkl/);
    }
    expect(() => parseRecording({ ...good, state: { cookie: 1 } })).toThrow('state.cookie');
  });

  it('lets an ordinary sentence and a stand-in name through', () => {
    expect(() =>
      parseRecording({ ...good, props: { text: 'Player 1 is ahead by 3 points, well played.' } }),
    ).not.toThrow();
  });
});

describe('parseRecording with keys that are no secret', () => {
  it('lets a game name a key that is no secret, with a reason, and only that key (K353)', () => {
    const hash = 'abcdefghijklmnopqrstuvwxyz0123456789ABCD';
    const props = { result: { secret: 'open', commitment: hash }, other: { token: 1, hash } };
    const notSecret = [
      { key: 'secret', reason: 'the name of a game mode, not a credential' },
      { key: 'commitment', reason: 'a public hash the players see' },
    ];
    // Without the allowlist: both are refused; with it: only what it does not name is.
    expect(() => parseRecording({ ...good, props })).toThrow('props.result.secret');
    let message = '';
    try {
      parseRecording({ ...good, props }, 'r', notSecret);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).not.toContain('props.result');
    expect(message).toContain('props.other.token');
    expect(message).toContain('props.other.hash');
    const fine = { result: props.result };
    expect(parseRecording({ ...good, props: fine }, 'r', notSecret).props).toEqual(fine);
  });

  it('exempts a named key’s own name and string only, not what is inside it', () => {
    const notSecret = [{ key: 'secret', reason: 'a mode name' }];
    expect(() =>
      parseRecording({ ...good, props: { secret: { password: 'x' } } }, 'r', notSecret),
    ).toThrow('props.secret.password');
  });

  it('refuses a named key without a reason or a name', () => {
    expect(() => parseRecording(good, 'r', [{ key: 'secret', reason: ' ' }])).toThrow('a reason');
    expect(() => parseRecording(good, 'r', [{ key: '', reason: 'x' }])).toThrow('a reason');
  });
});

describe('the checked-in recordings', () => {
  it('parse, and hold the numbers of the live screens', () => {
    expect(parseRecording(recordingFile('held-list'), 'held-list').props).toEqual({
      ...DEFAULT_HELD,
    });
    expect(parseRecording(recordingFile('dock-column'), 'dock-column').props).toEqual({
      ...DEFAULT_COLUMN,
    });
  });
});
