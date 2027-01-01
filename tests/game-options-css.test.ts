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

describe('the panel options of the website inventory in the stylesheets (K370)', () => {
  const panel = sheet('panel.css');
  const components = sheet('components.css');

  it('gives a panel a ground of the project’s own through one token that is not inherited', () => {
    expect(rule(components, '@property --sk-panel-ground')).toMatch(/inherits:\s*false/);
    expect(rule(components, '.sk-panel')).toContain('var(--sk-panel-ground, var(--sk-color-card))');
    expect(rule(components, '.sk-panel--inset')).toContain(
      'var(--sk-panel-ground, var(--sk-color-surface-2))',
    );
    // The held row's plate and the foot shadow take their ink from the same ground.
    expect(rule(panel, '.sk-panel-block')).toContain(
      'var(--sk-panel-ground, var(--sk-color-surface))',
    );
  });

  it('makes the solid look an opaque ground, not the translucent card', () => {
    expect(rule(panel, ".sk-panel-block[data-sk-look='solid']")).toContain(
      'background: var(--sk-panel-ground, var(--sk-color-surface));',
    );
  });

  it('names the padding once, and the band and the bare look read it', () => {
    expect(rule(components, '.sk-panel')).toContain(
      '--sk-panel-pad: min(var(--sk-space-3), 7.5vw);',
    );
    expect(rule(components, '.sk-panel--bare')).toContain('--sk-panel-pad-x: 0;');
    const band = rule(panel, '.sk-panel-band');
    expect(band).toContain('calc(-1 * var(--sk-panel-pad))');
    expect(band).toContain('calc(-1 * var(--sk-panel-pad-x))');
  });

  it('clips at the frame and lays the wash behind the panel’s words, inside the panel', () => {
    const clip = rule(panel, '.sk-panel-block[data-sk-clip]');
    expect(clip).toMatch(/overflow:\s*clip/);
    expect(clip).toMatch(/isolation:\s*isolate/);
    expect(clip).toMatch(/position:\s*relative/);
    const wash = rule(panel, '.sk-panel-wash');
    expect(wash).toMatch(/z-index:\s*-1/);
    expect(wash).toMatch(/pointer-events:\s*none/);
  });

  it('puts an aside that has no heading before it at the head’s end', () => {
    expect(rule(panel, '.sk-panel-head > .sk-panel-aside:only-child')).toContain(
      'margin-inline-start: auto;',
    );
  });

  it('has a row for the band, so the head, the body and the foot keep their own', () => {
    expect(rule(panel, '.sk-panel-block')).toContain('grid-template-rows: auto auto 1fr auto;');
    expect(rule(panel, '.sk-panel-band')).toContain('grid-row: 1;');
    expect(rule(panel, '.sk-panel-head')).toContain('grid-row: 2;');
    expect(rule(panel, '.sk-panel-body')).toContain('grid-row: 3;');
    expect(rule(panel, '.sk-panel-foot')).toContain('grid-row: 4;');
  });
});

describe('the game options in the stylesheets (K364)', () => {
  it('ends a name in an ellipsis on one line', () => {
    const body = rule(sheet('ranking.css'), ".sk-ranking[data-sk-names='ellipsis'] .sk-rank-body");
    expect(body).toMatch(/white-space:\s*nowrap/);
    expect(body).toMatch(/text-overflow:\s*ellipsis/);
    expect(body).toMatch(/overflow-wrap:\s*normal/);
  });

  it('lets a game set a lower row height on a fitted screen, never below the 24 px target floor (K374)', () => {
    const floor = 'max(var(--sk-min-target, 24px), var(--sk-list-row-height, 2.25rem))';
    expect(rule(sheet('ranking.css'), '.sk-rank-row')).toContain(`min-height: ${floor};`);
    expect(rule(sheet('ranking.css'), '.sk-rank-table th,\n.sk-rank-table td')).toContain(
      `height: ${floor};`,
    );
    expect(rule(sheet('podium.css'), '.sk-podium-step')).toContain(`min-height: ${floor};`);
  });

  it('paints a step’s block in its season, the text on it the kit’s on-season colour', () => {
    const css = sheet('podium.css');
    expect(rule(css, ".sk-podium-step[data-sk-tone='autumn']")).toContain('var(--sk-color-autumn)');
    // In the rows form as well as the steps (K375): the rule stands outside the container query.
    const block = rule(css, '.sk-podium-step[data-sk-tone] .sk-podium-base');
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
