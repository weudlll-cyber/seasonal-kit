/**
 * @file   tests/switch-marks.test.ts
 * @brief  The kit's CSS has no media query on a width or height: every shared switch point is a mark
 *         of `<html>` (src/viewMarks.ts, K167).
 *
 * Responsibility: no `@media` in css/ asks for a width, height or orientation (a container query in
 *                 rem stays); every `data-sk-…` switch mark the CSS reads is one `readView` sets, and
 *                 every mark `readView` sets is read by some rule, so none is dead.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (owner decision of 2026-12-09).
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readView } from '../src/viewMarks.js';

const dir = new URL('../css/', import.meta.url);
const sheets = readdirSync(dir)
  .filter((name) => name.endsWith('.css'))
  .map((name) => ({
    name,
    css: readFileSync(new URL(name, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
  }));

const all = sheets.map((s) => s.css).join('\n');
const SWITCH = /\bdata-sk-(under-\d+|two-columns|signed-in-as|low-strip|low-sheet|large-text)\b/g;

describe('the kit’s switch points', () => {
  it('are no media query on a width, a height or the orientation', () => {
    for (const { name, css } of sheets) {
      const queries = css.match(/@media[^{]*/g) ?? [];
      for (const query of queries) {
        expect(query, name).not.toMatch(/width|height|orientation/);
      }
    }
  });

  it('are the marks the decision sets, no more and no fewer', () => {
    const used = new Set(all.match(SWITCH));
    const set = new Set(Object.keys(readView(1280, 720, 16).marks));
    expect([...used].sort()).toEqual([...set].sort());
  });
});
