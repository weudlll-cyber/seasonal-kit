/**
 * @file   tests/game-options-css.test.ts
 * @brief  The stylesheet side of the options `Panel`, `Ranking` and `Podium` take for a game's swap (K364).
 *
 * Responsibility: a name cut with an ellipsis is one line that ends in "..."; a step's season colours its block in the
 *                 steps form with the kit's on-season text; the viewer's cheer is off where asked; the podium's step
 *                 heights are tokens with no specificity of their own, so a game's class on the block sets them; the
 *                 plain heading takes back the caption's look.
 * Depends on:     vitest, ./css
 * Source:         new in the kit (K364).
 */
import { describe, expect, it } from 'vitest';

import { rule, sheet } from './css.js';

describe('the game options in the stylesheets (K364)', () => {
  it('ends a name in an ellipsis on one line', () => {
    const body = rule(sheet('ranking.css'), ".sk-ranking[data-sk-names='ellipsis'] .sk-rank-body");
    expect(body).toMatch(/white-space:\s*nowrap/);
    expect(body).toMatch(/text-overflow:\s*ellipsis/);
    expect(body).toMatch(/overflow-wrap:\s*normal/);
  });

  it('paints a step’s block in its season, the text on it the kit’s on-season colour', () => {
    const css = sheet('podium.css');
    expect(rule(css, ".sk-podium-step[data-sk-tone='autumn']")).toContain('var(--sk-color-autumn)');
    const block = rule(
      css,
      "  .sk-podium[data-sk-form='steps'] .sk-podium-step[data-sk-tone] .sk-podium-base",
    );
    expect(block).toContain('var(--sk-podium-tone)');
    expect(block).toContain('var(--sk-color-on-season)');
  });

  it('switches the viewer’s cheer off where asked', () => {
    const body = rule(
      sheet('podium.css'),
      ".sk-podium-block[data-sk-cheer='off'] .sk-podium-step[data-sk-viewer] .sk-podium-figure",
    );
    expect(body).toMatch(/animation:\s*none/);
  });

  it('sets the step heights on a selector with no specificity, and nothing else there', () => {
    const tokens = rule(sheet('podium.css'), ':where(.sk-podium-block)');
    for (const name of [
      '--sk-podium-base',
      '--sk-podium-h-1',
      '--sk-podium-h-2',
      '--sk-podium-h-3',
    ]) {
      expect(tokens).toContain(name);
    }
    expect(tokens).not.toContain('container');
  });

  it('takes the caption’s look back for a plain heading', () => {
    const body = rule(sheet('panel.css'), ".sk-panel-title[data-sk-title-look='plain']");
    expect(body).toMatch(/text-transform:\s*none/);
    expect(body).toMatch(/font-size:\s*inherit/);
  });
});
