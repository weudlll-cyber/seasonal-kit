/**
 * @file   tests/blocks-css.test.ts
 * @brief  The base blocks' stylesheet, css/blocks.css (K262): built clean.
 *
 * Responsibility: every selector starts at an `sk-` class (no bare element is styled), no colour is
 *                 written out (light and dark come from the tokens), every custom property read is the
 *                 kit's, no `!important` (HANDBOOK "Building blocks" step 2), no text size under the
 *                 floor of 14 px, and components.css takes the file in.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (K262).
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

  it('is taken in by components.css', () => {
    expect(read('../css/components.css')).toContain("@import './blocks.css';");
  });
});
