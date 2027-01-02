/**
 * @file   tests/fit-floors.test.ts
 * @brief  The floor guard: one set of floors for every game, and css/fit.css equal to
 *         `FLOORS` (DECISIONS K14).
 *
 * Responsibility: `OWNER` is the one set the owner decided (2026-11-30): 14 px text, 24 px display
 *                 values, 22 px rows, 44 px touch targets, 14 px badges and the scale 0.6. `FLOORS`
 *                 equals it, so none can drift. A CSS value differing from
 *                 `FLOORS` fails, as does a second rule with values of its own. In CSS the
 *                 text, display, row and badge floors are `max(<px>, <px / 16>rem)`, so at a 32 px
 *                 root font they are twice the px: no fitted text of the kit drops below 14 px
 *                 times root / 16. The target floor is 44 px at every root font. Every target
 *                 floor and `--sk-min-target` keep WCAG 2.5.8's 24 px (K33). Every scaled
 *                 `font-size` of the kit's stylesheets must be floored by a floor variable or by
 *                 no less than the text floor.
 * Depends on:     vitest, node:fs, ../src/fit
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts (FIT_FLOOR) and its CSS at
 *                 866df03; seasonal-bingo-royale apps/web/src/minTextSize.test.ts at a43209a
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { FLOORS } from '../src/fit.js';

const OWNER = {
  scale: 0.6,
  ceiling: 1.5,
  text: 14,
  display: 24,
  row: 22,
  target: 44,
  badge: 14,
};
// WCAG 2.5.8 (AA, K33): the least any pointer target may be.
const MIN_POINTER_TARGET = 24;
const KINDS = ['text', 'display', 'row', 'target', 'badge'] as const;
const dir = new URL('../css/', import.meta.url);
const bare = (file: string): string =>
  readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = bare('fit.css');
// The floors are written in two files, each once: the text and badge floors in tokens.css (K41,
// where a game with no fit.css has them too) and the others in fit.css.
const floorSheets = css + bare('tokens.css');

// The floor custom properties of the two files, each as often as they set it: its px, and its
// rem where it follows the root font, in the order of KINDS.
const floorsInCss = (): [string, number, number | undefined][] =>
  [
    ...floorSheets.matchAll(
      /--sk-floor-(\w+):\s*(?:max\(([\d.]+)px,\s*([\d.]+)rem\)|([\d.]+)px)\s*;/g,
    ),
  ]
    .map((m): [string, number, number | undefined] => [
      m[1] ?? '',
      Number(m[2] ?? m[4]),
      m[3] === undefined ? undefined : Number(m[3]),
    ])
    .sort((a, b) => KINDS.indexOf(a[0] as never) - KINDS.indexOf(b[0] as never));

// What such a floor is, in px, at a root font.
const floorAt = (kind: string, root: number): number => {
  const [, px = 0, rem = 0] = floorsInCss().find(([name]) => name === kind) ?? [];
  return Math.max(px, rem * root);
};

describe('the floor guard', () => {
  it('is the owner’s one set', () => {
    expect(FLOORS).toEqual(OWNER);
  });

  it('writes that set once: text and badge in tokens.css, the rest in fit.css', () => {
    expect(floorsInCss()).toEqual(
      KINDS.map((kind) => [kind, OWNER[kind], kind === 'target' ? undefined : OWNER[kind] / 16]),
    );
    // No floor is written any other way, and fit.css writes none of the two tokens.css has.
    expect([...floorSheets.matchAll(/--sk-floor-\w+:/g)]).toHaveLength(KINDS.length);
    expect(css).not.toMatch(/--sk-floor-(text|badge):/);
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
    expect(FLOORS.target).toBeGreaterThanOrEqual(MIN_POINTER_TARGET);
  });
});

describe('the ceiling (K158)', () => {
  it('is one value, written into fit.css as the title cap', () => {
    expect(FLOORS.ceiling).toBe(OWNER.ceiling);
    expect(Number(/--sk-fit-ceiling:\s*([\d.]+)\s*;/.exec(css)?.[1])).toBe(OWNER.ceiling);
  });

  it('caps each scaled text size at the next larger token, and the title at the ceiling', () => {
    const cap = (name: string): string =>
      (
        new RegExp(
          `--sk-fit-font-size-${name}:\\s*max\\([^,]+,\\s*min\\(([\\s\\S]*?)\\)\\s*\\);`,
        ).exec(css)?.[1] ?? ''
      ).replace(/\s+/g, ' ');
    expect(cap('small')).toMatch(/, var\(--sk-font-size-body\)$/);
    expect(cap('body')).toMatch(/, var\(--sk-font-size-lead\)$/);
    expect(cap('lead')).toMatch(/, var\(--sk-font-size-title\)$/);
    expect(cap('title')).toContain('calc(var(--sk-fit-ceiling) * var(--sk-font-size-title))');
  });
});

describe('the floors under a larger root font', () => {
  it.each([16, 32])('lets no floor under what the reader chose at a %i px root font', (root) => {
    for (const kind of KINDS.filter((k) => k !== 'target')) {
      expect(floorAt(kind, root)).toBe((OWNER[kind] * root) / 16);
    }
    expect(floorAt('target', root)).toBe(OWNER.target);
    // A smaller root font keeps the px.
    expect(floorAt('text', 12)).toBe(OWNER.text);
  });

  it.each([16, 32])('never lets a fitted text of the kit under 14 px × %i / 16', (root) => {
    const sheets = readdirSync(dir).filter((f) => f.endsWith('.css'));
    const firsts = sheets.flatMap((file) =>
      [
        ...readFileSync(new URL(file, dir), 'utf8').matchAll(
          /font-size:\s*max\(\s*var\(--sk-floor-(\w+)\)[^;]*var\(--fit/g,
        ),
      ].map((m) => floorAt(m[1] ?? '', root)),
    );
    const scaled = sheets.flatMap((file) => [
      ...readFileSync(new URL(file, dir), 'utf8').matchAll(/font-size:[^;]*var\(--fit/g),
    ]);
    // Every scaled size starts with a floor variable, and each such floor holds.
    expect(firsts).toHaveLength(scaled.length);
    // The start card no longer fits (K378): the kit holds no fitted text, and a fitted text added later is held to the floor.
    for (const floor of firsts) expect(floor).toBeGreaterThanOrEqual((OWNER.text * root) / 16);
  });
});
