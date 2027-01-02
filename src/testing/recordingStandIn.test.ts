/**
 * @file   src/testing/recordingStandIn.test.ts
 * @brief  The stand-ins for fields a game names, and the recorder that writes a screen that shows them (K376).
 *
 * Responsibility: a named field's value is replaced by one of the same shape (length, hex, case, digits), the same value by
 *                 the same stand-in, another value by another, and never by something made from the value; only the named
 *                 keys change; a secret under another key is still refused; a field with no reason is refused; the
 *                 recorder writes the screen with the stand-ins and not one real value.
 * Depends on:     vitest, ./recordingStandIn, ./playRecorder; node:fs, node:os, node:path
 * Source:         new in the kit (K376).
 */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createRecorder, type ScreenRecorder } from './playRecorder.js';
import { fieldStandIns } from './recordingStandIn.js';

const SEED = 'a3f9c2d41b7e08a3f9c2d41b7e08a3f9c2d41b7e08a3f9c2d41b7e08a3f9c2d4';
const OTHER = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const fields = [{ key: 'seed', reason: 'the round seed, real on a verify card' }];

describe('fieldStandIns', () => {
  it('replaces a value by one of the same length that is still hex', () => {
    const { replace } = fieldStandIns(fields);
    const out = replace({ seed: SEED });
    expect(out.seed).not.toBe(SEED);
    expect(out.seed).toMatch(/^[0-9a-f]{64}$/);
    expect(replace({ seed: SEED.toUpperCase() })).toEqual({
      seed: expect.stringMatching(/^[0-9A-F]{64}$/) as string,
    });
  });

  it('gives the same value the same stand-in and another value another, for the table’s life', () => {
    const { replace } = fieldStandIns(fields);
    const a = replace({ seed: SEED });
    expect(replace({ nested: [{ seed: SEED }] })).toEqual({ nested: [a] });
    expect(replace({ seed: OTHER })).not.toEqual(a);
  });

  it('makes the stand-in from the order met and not from the value', () => {
    const one = fieldStandIns(fields).replace({ seed: SEED });
    const two = fieldStandIns(fields).replace({ seed: OTHER });
    // The first value met is the same stand-in whatever it was: nothing of the value is in it.
    expect(one).toEqual(two);
  });
});

describe('fieldStandIns below a named key', () => {
  it('replaces what an object or an array under a named key holds, and leaves a boolean', () => {
    const { replace } = fieldStandIns([{ key: 'code', reason: 'a real code' }]);
    const out = replace({
      code: { list: ['ab12', 7, true], deep: { word: 'cd' } },
      keep: ['ab12'],
    });
    expect(out.keep).toEqual(['ab12']);
    const inside = out.code as { list: [string, number, boolean]; deep: { word: string } };
    expect(inside.list[0]).toMatch(/^[a-f0-9]{4}$/);
    expect(inside.list[0]).not.toBe('ab12');
    expect(typeof inside.list[1]).toBe('number');
    expect(inside.list[2]).toBe(true);
    expect(inside.deep.word).not.toBe('cd');
  });

  it('keeps the shape of digits, letters, case and marks, and the digit count of a number', () => {
    const { replace } = fieldStandIns([{ key: 'code', reason: 'a real code' }]);
    const out = replace<{ code: string; other: string; count: number; n: { code: number } }>({
      code: 'Ab-12_xY',
      other: 'Ab-12_xY',
      count: 7,
      n: { code: 4821 },
    });
    expect(out.code).toMatch(/^[A-Z][a-z]-\d\d_[a-z][A-Z]$/);
    expect(out.other).toBe('Ab-12_xY');
    expect(out.count).toBe(7);
    expect(String(out.n.code)).toMatch(/^[1-9]\d{3}$/);
  });

  it('touches nothing where no field is named, and nothing else where one is', () => {
    const value = { seed: SEED, name: 'Ada', list: [1, null, true, { x: 'y' }] };
    expect(fieldStandIns([]).replace(value)).toEqual(value);
    const out = fieldStandIns(fields).replace(value);
    expect({ ...out, seed: '' }).toEqual({ ...value, seed: '' });
  });

  it('refuses a field with no name or no reason', () => {
    expect(() => fieldStandIns([{ key: '', reason: 'x' }])).toThrow('needs its name and a reason');
    expect(() => fieldStandIns([{ key: 'seed', reason: ' ' }])).toThrow(
      'needs its name and a reason',
    );
  });
});

describe('the recorder with named fields', () => {
  let folder = '';
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'sk-standin-'));
  });
  afterEach(() => {
    rmSync(folder, { recursive: true, force: true });
  });
  const page = {} as Page;
  const game = (props: Record<string, string>, standIn = fields): ScreenRecorder => ({
    screens: { verify: () => Promise.resolve({ props }) },
    standIn,
  });
  const written = (): string =>
    readdirSync(join(folder, 'recordings'))
      .map((f) => readFileSync(join(folder, 'recordings', f), 'utf8'))
      .join('');

  it('writes a screen that shows a seed and a hash with stand-ins, no real value, and is clean', async () => {
    const props = { seed: SEED, commitment: OTHER };
    const recorder = createRecorder(folder, {
      ...game(props, [...fields, { key: 'commitment', reason: 'the round commitment' }]),
    });
    await recorder.visit(page, 'w');
    expect(() => {
      recorder.assertClean();
    }).not.toThrow();
    const text = written();
    expect(text).not.toContain(SEED);
    expect(text).not.toContain(OTHER);
    expect(text).toMatch(/"seed": "[0-9a-f]{64}"/);
    expect(text).toMatch(/"commitment": "[0-9a-f]{64}"/);
  });

  it('still refuses a secret under a key it was not told of, by path and without its value', async () => {
    const recorder = createRecorder(folder, game({ seed: SEED, token: OTHER }));
    await recorder.visit(page, 'w');
    expect(existsSync(join(folder, 'recordings'))).toBe(false);
    expect(() => {
      recorder.assertClean();
    }).toThrow('props.token');
    expect(() => {
      recorder.assertClean();
    }).not.toThrow(OTHER);
  });
});
