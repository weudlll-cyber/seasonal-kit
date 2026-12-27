/**
 * @file   tests/block-sheets-css.test.ts
 * @brief  The sheets of the blocks that have a shell of their own (css/panel.css, css/ranking.css; K274): built clean.
 *
 * Responsibility: in each sheet every selector starts at an `sk-` class (no bare element is styled; a zero-
 *                 specificity `:where(.sk-…)` default counts), no colour is written out (light and dark come from
 *                 the tokens), every custom property read is the kit's, no `!important`, no text size under the
 *                 floor, no media query for a window size (a block answers to its own width by a container query),
 *                 and ./blocks.css takes the sheet in. The panel's own rules: its root is a container of its own
 *                 width, its body scrolls and carries no scroll-box class (the foot shadow is a list's, K271), and a
 *                 tone is a season's colour from the kit's tokens.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (K274); the checks are those of ./blocks-css.test.ts.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const SHEETS = ['panel.css', 'ranking.css', 'podium.css'] as const;

interface Rule {
  readonly selectors: string[];
  readonly body: string;
}

function parse(sheet: string): { css: string; rules: Rule[] } {
  const css = read(`../css/${sheet}`).replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: (m[1] ?? '').split(',').map((s) => s.trim()),
    body: m[2] ?? '',
  }));
  return { css, rules };
}

describe.each(SHEETS)('css/%s', (sheet) => {
  const { css, rules } = parse(sheet);

  it('styles only kit classes', () => {
    const bare = rules
      .flatMap((r) => r.selectors)
      .map((s) => s.replace(/^:where\((\.sk-[\w-]+)\)$/, '$1'))
      .filter(
        (s) => !s.startsWith('.sk-') && !s.startsWith('@') && s !== ':root' && !/^\d+%$/.test(s),
      );
    expect(bare).toEqual([]);
  });

  it('writes no colour out and reads only kit properties', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i);
    // `--fit` is the result's scale (./fit.css), the one property of the kit's that is not `sk-` prefixed.
    for (const used of css.matchAll(/var\((--[\w-]+)/g)) expect(used[1]).toMatch(/^--(sk-|fit$)/);
  });

  it('forces nothing with !important', () => {
    expect(css).not.toContain('!important');
  });

  it('sets no text size under the floor', () => {
    for (const size of css.matchAll(/font-size:\s*([^;]+);/g)) {
      expect(size[1], 'a text size').toMatch(/var\(--sk-(floor-text|font-size-[a-z]+)\)/);
    }
  });

  it('answers to no window size: no media query for a width or a height', () => {
    expect(css).not.toMatch(/@media[^{]*\((min|max)-(width|height)/);
  });

  it('is taken in by blocks.css', () => {
    expect(read('../css/blocks.css')).toContain(`@import './${sheet}';`);
  });
});

describe('css/panel.css', () => {
  const { css, rules } = parse('panel.css');
  const body = (selector: string): string =>
    rules
      .filter((r) => r.selectors.includes(selector))
      .map((r) => r.body)
      .join('');

  it('makes the root a container of its own width and a column that gives the body the rest', () => {
    expect(body('.sk-panel-block')).toMatch(/container:\s*sk-panel\s*\/\s*inline-size;/);
    // `auto` and not 0 as the body's minimum: its own `min-height` (a list's least rows) is then kept.
    expect(body('.sk-panel-block')).toMatch(/grid-template-rows:\s*auto minmax\(auto, 1fr\) auto;/);
    expect(body('.sk-panel-block')).toMatch(/min-height:\s*0;/);
    expect(css).toMatch(/@container sk-panel \(max-width: \d+rem\)/);
  });

  it('scrolls the body only, and gives it no scroll-box class or foot shadow of its own', () => {
    expect(body('.sk-panel-body')).toMatch(/overflow-y:\s*auto;/);
    expect(body('.sk-panel-foot')).not.toMatch(/overflow/);
    expect(body('.sk-panel-head')).not.toMatch(/overflow/);
    expect(css).not.toContain('sk-scroll-box');
    expect(css).not.toContain('::after');
  });

  it('colours a tone from the kit’s season tokens, one per season', () => {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      expect(body(`.sk-panel-block[data-sk-tone='${season}']`)).toContain(
        `border-color: var(--sk-color-${season});`,
      );
    }
  });
});

describe('css/ranking.css', () => {
  const { css, rules } = parse('ranking.css');
  const body = (selector: string): string =>
    rules
      .filter((r) => r.selectors.includes(selector))
      .map((r) => r.body)
      .join('');

  it('scrolls, shadows and sticks nothing of its own: the scroll box and its own-row rule do', () => {
    expect(css).not.toMatch(/overflow(-y)?:\s*(auto|scroll)/);
    expect(css).not.toContain('animation');
    expect(css).not.toContain('sk-foot');
    expect(css).not.toContain('own-pin');
  });

  it('holds only the table head with a sticky rule, one head high, and the own row below it', () => {
    expect([...css.matchAll(/position:\s*sticky/g)]).toHaveLength(1);
    expect(body('.sk-rank-table thead th')).toMatch(/position:\s*sticky;[\s\S]*top:\s*0;/);
    expect(body('.sk-rank-table thead th')).toContain('height: var(--sk-rank-head-height);');
    expect(body('.sk-rank-table tr[data-sk-own]')).toContain(
      '--sk-own-top: var(--sk-rank-head-height);',
    );
  });

  it('gives the own row its ground by the kit’s own-row token, not a rule of its own', () => {
    expect(css).toContain('--sk-own-ground: var(--sk-rank-own);');
    expect(read('../css/scroll-box.css')).toMatch(/var\(--sk-own-ground, var\(--sk-color-card\)\)/);
    // The game’s tint and the row’s tint are tokens with a default, never a literal.
    expect(css).toMatch(/--sk-rank-own:\s*var\(--sk-color-active-bg\);/);
    expect(css).toMatch(/--sk-rank-row-tint:\s*var\(--sk-color-surface-2\);/);
  });

  it('draws the three medals from the three tokens and the moved mark without a glyph', () => {
    expect(body('.sk-rank-row[data-sk-medal] .sk-rank-place::before')).toContain(
      '--sk-metal: var(--sk-medal-1);',
    );
    expect(body(".sk-rank-row[data-sk-medal='2'] .sk-rank-place::before")).toContain(
      '--sk-metal: var(--sk-medal-2);',
    );
    expect(body(".sk-rank-row[data-sk-medal='3'] .sk-rank-place::before")).toContain(
      '--sk-metal: var(--sk-medal-3);',
    );
    expect(body('.sk-rank-row[data-sk-moved] .sk-rank-body::after')).toContain("content: '';");
    expect(css).not.toMatch(/content:\s*'[^']/);
  });

  it('cuts a long name with an ellipsis and counts no letters', () => {
    expect(body('.sk-rank-body')).toMatch(/min-width:\s*0;[\s\S]*text-overflow:\s*ellipsis;/);
    expect(css).not.toMatch(/floor|--name-|--note-|\bch\b/);
  });

  it('answers to the root’s own width: a narrow form and, from a width, two columns that fill down first', () => {
    expect(body('.sk-ranking')).toMatch(/container:\s*sk-ranking\s*\/\s*inline-size;/);
    expect(css).toMatch(/@container sk-ranking \(max-width: \d+rem\)/);
    expect(css).toMatch(/@container sk-ranking \(min-width: \d+rem\)/);
    expect(body(".sk-rank-list[data-sk-columns='2']")).toMatch(/grid-auto-flow:\s*column;/);
  });
});

describe('css/podium.css', () => {
  const { css, rules } = parse('podium.css');
  const body = (selector: string): string =>
    rules
      .filter((r) => r.selectors.includes(selector))
      .map((r) => r.body)
      .join('');

  it('sets the three step heights and the figures as tokens whose defaults are Mini Games’ podium', () => {
    expect(body(':root')).toContain('--sk-podium-h-1: 2.5rem;');
    expect(body(':root')).toContain('--sk-podium-h-2: 1.75rem;');
    expect(body(':root')).toContain('--sk-podium-h-3: 1.25rem;');
    expect(body(':root')).toContain('--sk-podium-figure-1: 3.25rem;');
    expect(body(':root')).toContain('--sk-podium-figure: 2.75rem;');
  });

  it('gives a step the height of its place number’s token times the result’s scale, so a tie shares it', () => {
    for (const step of ['1', '2', '3']) {
      expect(body(`.sk-podium-step[data-sk-step='${step}']`)).toContain(
        `--sk-podium-step-by-place: calc(var(--sk-podium-h-${step}) * var(--fit, 1));`,
      );
    }
    expect(css).not.toMatch(/data-sk-place/);
  });

  it('puts the first in the middle by order, in the steps form only', () => {
    expect(body('.sk-podium')).toContain('--sk-podium-order-1: 2;');
    expect(body('.sk-podium')).toContain('--sk-podium-order-2: 1;');
    expect(body(".sk-podium[data-sk-form='rows']")).toContain('--sk-podium-order-1: 0;');
    expect(body('.sk-podium-step:nth-child(1)')).toContain('order: var(--sk-podium-order-1);');
  });

  it('takes the rows form by the root’s own width (a container query), as it does when forced', () => {
    expect(body('.sk-podium')).toMatch(/container:\s*sk-podium\s*\/\s*inline-size;/);
    expect(css).toMatch(/@container sk-podium \(max-width: 18rem\)/);
    expect(css).toMatch(
      /@container sk-podium \(max-width: 18rem\) \{\s*\.sk-podium\[data-sk-form='steps'\]/,
    );
  });

  it('cuts a name with an ellipsis on one line and counts no letters', () => {
    expect(body('.sk-podium-name')).toMatch(/white-space:\s*nowrap;/);
    expect(body('.sk-podium-name')).toContain('text-overflow: ellipsis;');
  });

  it('plays the jump once and only where the viewer has not asked for less motion', () => {
    const motion = css.slice(css.indexOf('@media'));
    expect(motion).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
    expect(motion).toMatch(/animation:\s*sk-podium-cheer [^;]* 1;/);
    expect(css.match(/animation:/g)).toHaveLength(1);
    expect(css).toContain('@keyframes sk-podium-cheer');
    expect(css).not.toContain('prefers-reduced-motion: reduce');
  });

  it('scrolls nothing of its own: the winners’ box is the kit’s scroll box', () => {
    expect(css).not.toMatch(/overflow(-y)?:\s*(auto|scroll)/);
    expect(css).not.toContain('position: sticky');
  });
});

describe('css/tokens.css medals', () => {
  const tokens = read('../css/tokens.css');

  it('names three metals, each made of tokens the dark theme replaces', () => {
    expect(tokens).toMatch(/--sk-medal-1:\s*var\(--sk-color-autumn\);/);
    expect(tokens).toMatch(/--sk-medal-2:\s*color-mix\(in srgb, var\(--sk-color-text-muted\) 40%/);
    expect(tokens).toMatch(/--sk-medal-3:\s*var\(--sk-color-summer\);/);
  });
});
