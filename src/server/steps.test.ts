/**
 * @file   src/server/steps.test.ts
 * @brief  The steps header at its limits: each test fails if the limit it names is changed.
 *
 * Responsibility: a name of 40 characters and no more, a header of 2 048 characters, three steps and no fourth, what
                  is not a step, and a stray character after valid base64url.
 * Depends on:     vitest
 * Source:         new in the kit; moved out of ./edges.test.ts (audit 08-13), where mutation testing
 *                 found these edges unguarded (night audit 2026-11-25, piece 3).
 */
import { describe, expect, it } from 'vitest';

import { stepsFrom } from './steps.js';

const encode = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64url');
const STEP = { ladder: 'holder', name: 'Holder', icon: null };

describe('the steps header at its limits', () => {
  it('takes a name of 40 characters and refuses one of 41 or none', () => {
    const named = (name: string) => stepsFrom(encode([{ ...STEP, name }]), 'each');
    expect(named('a'.repeat(40)).steps).toHaveLength(1);
    expect(named('a'.repeat(41))).toEqual({ steps: [], bad: true });
    expect(named('  ')).toEqual({ steps: [], bad: true });
    expect(named('a')).toMatchObject({ bad: false });
  });

  it('refuses what is not a step, and never throws on it', () => {
    for (const item of [
      null,
      5,
      'x',
      true,
      [],
      {},
      { ...STEP, ladder: 'miner' },
      { ...STEP, ladder: 3 },
    ]) {
      expect(stepsFrom(encode([STEP, item]), 'each')).toEqual({ steps: [STEP], bad: true });
    }
  });

  it('takes three steps, refuses the fourth, and is bad past three', () => {
    const three = stepsFrom(encode([STEP, STEP, STEP]), 'all');
    expect(three).toMatchObject({ bad: false });
    expect(three.steps).toHaveLength(3);
    const four = stepsFrom(encode([STEP, STEP, STEP, STEP]), 'each');
    expect(four.steps).toHaveLength(3);
    expect(four.bad).toBe(true);
    expect(stepsFrom(encode([STEP, STEP, STEP, STEP]), 'all')).toEqual({ steps: [], bad: true });
  });

  it('takes a header of 2 048 characters and refuses one longer', () => {
    // 1 536 bytes of JSON are 2 048 base64url characters, with no padding.
    const exact = Buffer.from('[]' + ' '.repeat(1534)).toString('base64url');
    expect(exact).toHaveLength(2048);
    expect(stepsFrom(exact, 'each')).toEqual({ steps: [], bad: false });
    const longer = Buffer.from('[]' + ' '.repeat(1537)).toString('base64url');
    expect(stepsFrom(longer, 'each')).toEqual({ steps: [], bad: true });
  });

  it('refuses a header with anything but base64url in it, front, back or padding', () => {
    for (const header of ['W10!', '!W10', 'W10===', 'W10 ', 'W10\n']) {
      expect(stepsFrom(header, 'each')).toEqual({ steps: [], bad: true });
    }
    expect(stepsFrom('W10', 'each')).toEqual({ steps: [], bad: false });
    expect(stepsFrom(undefined, 'each')).toEqual({ steps: [], bad: true });
    expect(stepsFrom('', 'each')).toEqual({ steps: [], bad: true });
  });
});
