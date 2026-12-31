/**
 * @file   src/figure.property.test.ts
 * @brief  Property tests (fast-check) for `parseFigure`, the parser of the website's figure code
 *         (K153), as ./parsers.property.test.ts does for the other parsers.
 *
 * Responsibility: random and hostile input never throws; a code is accepted exactly when an
 *                 oracle written another way accepts it (version 1, 19 characters of [0-9a-z],
 *                 every field an id of its family); a valid code with any character changed to
 *                 one outside the alphabet, cut, lengthened or with another version is refused;
 *                 non-strings are refused.
 * Depends on:     vitest, fast-check
 * Source:         new in the kit.
 */
import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { FIGURE_FIELDS } from './figureCatalogue.js';
import { figureCode, parseFigure } from './figureCode.js';
import { randomFigure } from './figureRandom.js';

// A fixed seed, so CI runs the same cases every time; FC_SEED tries others.
const RUNS = { numRuns: 400, seed: Number(process.env['FC_SEED'] ?? 20261207) };
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

// The contract spelled out another way: walk the fields, read each as a base-36 number by hand.
function oracle(s: string): boolean {
  if (s.length !== 19 || s[0] !== '1') return false;
  if (!Array.from(s).every((c) => DIGITS.includes(c))) return false;
  let at = 1;
  return FIGURE_FIELDS.every(([, family, width]) => {
    let id = 0;
    for (const c of s.slice(at, at + width)) id = id * 36 + DIGITS.indexOf(c);
    at += width;
    return family.some((p) => p.id === id);
  });
}

const valid = fc
  .string({ minLength: 1, maxLength: 12 })
  .map((seed) => figureCode(randomFigure(seed)));
const near = fc
  .string({ unit: fc.constantFrom(...Array.from(DIGITS)), minLength: 19, maxLength: 19 })
  .map((s) => `1${s.slice(1)}`);

describe('parseFigure', () => {
  it('accepts every code figureCode writes', async () => {
    await fc.assert(
      fc.property(valid, (code) => parseFigure(code) !== undefined),
      RUNS,
    );
  });

  it('agrees with the oracle on any string, hostile ones included, and never throws', async () => {
    const text = fc.oneof(fc.string(), fc.string({ unit: 'binary' }), near, valid);
    let accepted = 0;
    await fc.assert(
      fc.property(text, (s) => {
        const ok = parseFigure(s) !== undefined;
        if (ok) accepted += 1;
        return ok === oracle(s);
      }),
      RUNS,
    );
    expect(accepted).toBeGreaterThan(50);
  });

  it('refuses a valid code changed, cut, lengthened or of another version', async () => {
    const edited = fc
      .tuple(valid, fc.nat(18), fc.constantFrom('A', 'Z', '-', ' ', '%', '\n', 'é', '\u0000'))
      .chain(([code, at, bad]) =>
        fc.constantFrom(
          code.slice(0, at) + bad + code.slice(at + 1),
          code.slice(0, at),
          `${code}0`,
          `2${code.slice(1)}`,
          `0${code.slice(1)}`,
        ),
      );
    await fc.assert(
      fc.property(edited, (s) => parseFigure(s) === undefined),
      RUNS,
    );
  });

  it('refuses anything that is not a string, a lying toString included', async () => {
    const code = figureCode(randomFigure('x'));
    expect(parseFigure({ toString: () => code })).toBeUndefined();
    await fc.assert(
      fc.property(
        fc.anything().filter((v) => typeof v !== 'string'),
        (v) => parseFigure(v) === undefined,
      ),
      RUNS,
    );
  });
});
