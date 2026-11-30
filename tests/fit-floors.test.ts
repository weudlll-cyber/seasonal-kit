/**
 * @file   tests/fit-floors.test.ts
 * @brief  The floor guard: one set of floors for every game, and css/fit.css equal to
 *         `FIT_FLOORS` (DECISIONS K14).
 *
 * Responsibility: `OWNER` is the one set the owner decided (2026-11-30): 14 px text, 24 px display
 *                 values, 22 px rows, 44 px touch targets, 14 px badges and the scale 0.6. Every
 *                 game's entry equals it, so none can drift. A CSS value differing from
 *                 `FIT_FLOORS` fails, as does a second rule with values of its own. Every target
 *                 floor and `--sk-min-target` keep WCAG 2.5.8's 24 px (K33). Every scaled
 *                 `font-size` of the kit's stylesheets must be floored by a floor variable or by
 *                 no less than the text floor.
 * Depends on:     vitest, node:fs, ../src/fit
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts (FIT_FLOOR) and its CSS at
 *                 866df03; seasonal-bingo-royale apps/web/src/minTextSize.test.ts at a43209a
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { FIT_FLOORS, MIN_POINTER_TARGET, type FitFloors, type FitGame } from '../src/fit.js';

const OWNER: FitFloors = { scale: 0.6, text: 14, display: 24, row: 22, target: 44, badge: 14 };
const GAMES: readonly FitGame[] = ['mini-games', 'bingo', 'seasonal-party', 'cases'];
const KINDS = ['text', 'display', 'row', 'target', 'badge'] as const;
const dir = new URL('../css/', import.meta.url);
const css = readFileSync(new URL('fit.css', dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// The floor custom properties of the file, in px, each as often as the file sets it.
const floorsInCss = (): [string, number][] =>
  [...css.matchAll(/--sk-floor-(\w+):\s*([\d.]+)px/g)].map((m) => [m[1] ?? '', Number(m[2])]);

describe('the floor guard', () => {
  it('gives every game the owner’s one set, and knows no other game', () => {
    expect(Object.keys(FIT_FLOORS).sort()).toEqual([...GAMES].sort());
    for (const game of GAMES) expect(FIT_FLOORS[game]).toEqual(OWNER);
  });

  it('writes that set into fit.css once, for the page and each named game', () => {
    expect(floorsInCss()).toEqual(KINDS.map((kind) => [kind, OWNER[kind]]));
    expect(css).toMatch(/:root,\s*\[data-sk-game\]\s*\{/);
  });

  it('floors every scaled text size of the kit with a floor variable or ≥ the text floor', () => {
    const sheets = readdirSync(dir).filter((f) => f.endsWith('.css'));
    const low = sheets.flatMap((file) =>
      [
        ...readFileSync(new URL(file, dir), 'utf8').matchAll(
          /font-size:\s*max\(\s*([^,]+),\s*calc\(var\(--fit/g,
        ),
      ]
        .map((m) => (m[1] ?? '').trim())
        .filter((first) => !first.startsWith('var(--sk-floor-'))
        .filter((first) => Number.parseFloat(first) < OWNER.text)
        .map((first) => `${file}: ${first}`),
    );
    expect(low).toEqual([]);
  });

  it('keeps every pointer target at 24 px or more, in fit.css too (WCAG 2.5.8, K33)', () => {
    expect(MIN_POINTER_TARGET).toBe(24);
    const inCss = /--sk-min-target:\s*([\d.]+)px/.exec(css)?.[1];
    expect(Number(inCss)).toBe(MIN_POINTER_TARGET);
    for (const floors of Object.values(FIT_FLOORS)) {
      expect(floors.target).toBeGreaterThanOrEqual(MIN_POINTER_TARGET);
    }
  });
});
