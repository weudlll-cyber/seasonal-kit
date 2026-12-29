/**
 * @file   tests/new-findings.test.ts
 * @brief  "New against the base" (K272): a moved finding is not new, a second copy of one is, a gone one is not.
 *
 * Responsibility: tools/newFindings.mjs matches a gate's findings on the head against the base by their key. A key
 *                 that the base has as often as the head is not new; one more of the same key is; a key the base
 *                 had and the head lacks is not reported.
 * Source:         new in the kit (K272).
 */
import { describe, expect, it } from 'vitest';

import { countsByKey, newFindings } from '../tools/newFindings.mjs';

const f = (key: string, text = key): { key: string; text: string } => ({ key, text });

describe('newFindings', () => {
  it('reports nothing where the head has the findings of the base, whatever their text says', () => {
    const base = [f('a.ts|exports|x', 'a.ts:10 x'), f('b.ts|exports|y', 'b.ts:3 y')];
    const head = [f('b.ts|exports|y', 'b.ts:40 y'), f('a.ts|exports|x', 'a.ts:12 x')];
    expect(newFindings(base, head)).toEqual([]);
  });

  it('reports a finding the base did not have, and only that one', () => {
    const base = [f('a')];
    const head = [f('a'), f('b', 'b at the head')];
    expect(newFindings(base, head)).toEqual([f('b', 'b at the head')]);
  });

  it('counts a key as often as it occurs: one more of it is new, as many as before are not', () => {
    expect(newFindings([f('a')], [f('a'), f('a')])).toHaveLength(1);
    expect(newFindings([f('a'), f('a')], [f('a'), f('a')])).toEqual([]);
    expect(newFindings([f('a'), f('a')], [f('a')])).toEqual([]);
  });

  it('does not report a finding that is gone from the head', () => {
    expect(newFindings([f('a'), f('b')], [f('b')])).toEqual([]);
    expect(newFindings([f('a')], [])).toEqual([]);
  });

  it('reports every finding where the base has none', () => {
    expect(newFindings([], [f('a'), f('b')])).toHaveLength(2);
  });
});

describe('countsByKey', () => {
  it('counts the occurrences of each key', () => {
    expect([...countsByKey([f('a'), f('b'), f('a')])]).toEqual([
      ['a', 2],
      ['b', 1],
    ]);
  });
});
