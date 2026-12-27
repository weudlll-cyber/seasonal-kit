/**
 * @file   tests/block-sheets-css.test.ts
 * @brief  The sheets of the blocks that have a shell of their own (css/panel.css; K274): built clean.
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
const SHEETS = ['panel.css'] as const;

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
      .filter((s) => !s.startsWith('.sk-') && !s.startsWith('@'));
    expect(bare).toEqual([]);
  });

  it('writes no colour out and reads only kit properties', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(rgb|hsl)a?\(/i);
    for (const used of css.matchAll(/var\((--[\w-]+)/g)) expect(used[1]).toMatch(/^--sk-/);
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
    rules.find((r) => r.selectors.includes(selector))?.body ?? '';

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
