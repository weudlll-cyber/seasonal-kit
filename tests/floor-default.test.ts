/**
 * @file   tests/floor-default.test.ts
 * @brief  The text and badge floors are written once, in tokens.css, where a game with no fit.css
 *         has them too (K41, v0.13.0; the badge's since v0.68.0).
 *
 * Responsibility: css/tokens.css gives the text floor and the badge floor the games' value, in a
 *                 rule of zero specificity (`:where(:root)`), so a game that loads no
 *                 fit.css has a floor under the header, the bar, the dock and the unread badge.
 *                 css/fit.css writes neither (tests/fit-floors.test.ts). They are not among the
 *                 49 shared tokens and not read as such.
 * Depends on:     vitest, node:fs, ../scripts/css-tokens.mjs, ../src/fit
 * Source:         seasonal-bingo-royale apps/web/src/shell/header.css at 3a00729 (its note that
 *                 it loads no fit.css, so the floor is not set).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readTokens } from '../scripts/css-tokens.mjs';
import { FLOORS } from '../src/fit.js';

const tokens = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

describe('the text floor default (K41)', () => {
  it('is the games’ text floor, in a rule of zero specificity', () => {
    const floor = String(FLOORS.text);
    const value = String.raw`max\(${floor}px,\s*0\.875rem\)`;
    const rule = String.raw`:where\(:root\)\s*\{[^}]*--sk-floor-text:\s*${value};`;
    expect(tokens).toMatch(new RegExp(rule));
  });

  it('has the badge floor in the same rule, so the bar’s badge needs no fit.css', () => {
    const value = String.raw`max\(${String(FLOORS.badge)}px,\s*0\.875rem\)`;
    const rule = String.raw`:where\(:root\)\s*\{[^}]*--sk-floor-badge:\s*${value};`;
    expect(tokens).toMatch(new RegExp(rule));
  });

  it('is not a shared token: the 49 are unchanged and none is a floor', () => {
    const light = readTokens(tokens).light;
    expect(light.size).toBe(49);
    expect(light.has('--sk-floor-text')).toBe(false);
    expect(light.has('--sk-floor-badge')).toBe(false);
  });
});
