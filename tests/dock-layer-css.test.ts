/**
 * @file   tests/dock-layer-css.test.ts
 * @brief  The docked screen's overlay layer, css/dock.css (K262): the same place as the content, by CSS alone.
 *
 * Responsibility: the wrapper is positioned and takes the content box's place in the screen; the layer lies in
 *                 it at `inset: 0` over the box, takes no click of its own (what it holds does) and sets no
 *                 size from a script (no custom property of a measured size).
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (K262).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../css/dock.css', import.meta.url), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);
const body = (selector: string): string => {
  const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) =>
    (m[1] ?? '').split(',').some((s) => s.trim() === selector),
  );
  return rule?.[2] ?? '';
};

describe('css/dock.css, the overlay layer', () => {
  it("has the wrapper take the content box's place and hold the layer", () => {
    expect(body('.sk-docked-content')).toMatch(/flex:\s*1;/);
    expect(body('.sk-docked-content')).toMatch(/min-height:\s*0;/);
    expect(body('.sk-docked-content')).toMatch(/position:\s*relative;/);
  });

  it('draws no layer while it holds nothing, so no sweep finds a part over the rows', () => {
    expect(body('.sk-docked-layer:empty')).toMatch(/display:\s*none;/);
  });

  it('puts the layer over the content with inset 0, and lets a click through where it holds nothing', () => {
    expect(body('.sk-docked-layer')).toMatch(/position:\s*absolute;/);
    expect(body('.sk-docked-layer')).toMatch(/inset:\s*0;/);
    expect(body('.sk-docked-layer')).toMatch(/pointer-events:\s*none;/);
    expect(body('.sk-docked-layer > *')).toMatch(/pointer-events:\s*auto;/);
  });
});
