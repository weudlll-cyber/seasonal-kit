/**
 * @file   tests/blocks-css.test.ts
 * @brief  The base blocks' stylesheet, css/blocks.css (K263): built clean.
 *
 * Responsibility: every selector starts at an `sk-` class (no bare element is styled), no colour is
 *                 written out (light and dark come from the tokens), every custom property read is the
 *                 kit's, no `!important` (HANDBOOK "Building blocks" step 2), no text size under the
 *                 floor of 14 px, and components.css takes the file in. The help panel's place is CSS only: it
 *                 fills the docked screen's overlay layer (css/dock.css) or, with none, the window; no
 *                 custom property carries a measured size.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (K263).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');
const raw = read('../css/blocks.css');
const css = raw.replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: (m[1] ?? '').split(',').map((s) => s.trim()),
  body: m[2] ?? '',
}));

describe('css/blocks.css', () => {
  it('styles only kit classes', () => {
    // A rule for the phone's view may stand behind the root's mark (../src/viewMarks.ts).
    const bare = rules
      .flatMap((r) => r.selectors)
      .map((s) => s.replace(/^:where\(html\[data-sk-[\w-]+(='\w+')?\]\)\s+/, ''))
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

  it('places the help panel by CSS alone: it fills its layer, or the window with none', () => {
    const body = (selector: string): string =>
      rules.find((r) => r.selectors.includes(selector))?.body ?? '';
    expect(body('.sk-help-panel')).toMatch(/position:\s*fixed;[\s\S]*inset:\s*0;/);
    expect(body('.sk-docked-layer > .sk-help-panel')).toMatch(/position:\s*absolute;/);
    expect(css).not.toMatch(/--sk-help-(top|left|width|height)/);
    expect(css).not.toContain('data-sk-over');
  });

  it('stretches no confirmation button: one width for the plain and the typed form, on every size', () => {
    const grown = rules
      .filter((r) => r.selectors.some((s) => /sk-confirm/.test(s) && /\.sk-btn|button/.test(s)))
      .filter((r) =>
        /flex(-grow)?:\s*[1-9]|width:\s*100%|justify-content:\s*(stretch|space-)/.test(r.body),
      );
    expect(grown.map((r) => r.selectors)).toEqual([]);
  });

  it('is taken in by components.css', () => {
    expect(read('../css/components.css')).toContain("@import './blocks.css';");
  });
});

describe('css/blocks.css, banner and one-line confirmation', () => {
  it('keeps a gap under a banner that has a line after it, and none under the last one (K354)', () => {
    const gap = rules.find((r) => r.selectors.includes('.sk-banner:not(:last-child)'));
    expect(gap?.body).toMatch(/margin-block-end:\s*var\(--sk-banner-gap,\s*var\(--sk-space-2\)\)/);
    // The banner itself sets no margin at its foot: the gap belongs to the rule above only.
    const own = rules.find((r) => r.selectors.includes('.sk-banner'));
    expect(own?.body).not.toMatch(/margin/);
  });

  it('keeps the one-line confirmation on one line, also on a phone, where the phone rule stands before it (K355)', () => {
    const body = (selector: string): string =>
      rules.find((r) => r.selectors.includes(selector))?.body ?? '';
    expect(body('.sk-confirm--inline')).toMatch(/display:\s*flex/);
    expect(body('.sk-confirm--inline .sk-confirm-question')).toMatch(/white-space:\s*nowrap/);
    expect(body('.sk-confirm--inline .sk-confirm-buttons')).toMatch(/flex-wrap:\s*nowrap/);
    // Same weight as the phone's grid, so the later rule wins: the inline form must come after it.
    expect(css.indexOf('.sk-confirm--inline {')).toBeGreaterThan(
      css.indexOf("html[data-sk-view='phone']) .sk-confirm {"),
    );
  });
});
