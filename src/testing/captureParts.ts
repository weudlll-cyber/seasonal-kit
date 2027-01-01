/**
 * @file   src/testing/captureParts.ts
 * @brief  The marked parts of a page and where they are in its picture (picture review, K379).
 *
 * Responsibility: `partsOf(page)` lists the elements that carry a test id (`data-testid`) or one of the kit's
 *                 marks (`data-sk-part`, `data-sk-block`), each with its name and its box in picture pixels
 *                 (the box in the window times the device pixel ratio, cut to the window). The name is the test
 *                 id, else `part:<value>`, else `block:<value>`. `capture` writes them into the take's entry,
 *                 so the review can name the part of the screen under a change; an element that is not shown
 *                 or has no area is left out, and at most `MOST` are kept (the largest).
 * Depends on:     playwright (`Page`)
 * Source:         new in the kit (picture review, K379).
 */
import type { Page } from '@playwright/test';

import type { Part } from './captureTake.js';

const MOST = 300;

export async function partsOf(page: Page): Promise<Part[]> {
  const all = await page.evaluate(() => {
    const ratio = window.devicePixelRatio;
    const wide = Math.round(window.innerWidth * ratio);
    const high = Math.round(window.innerHeight * ratio);
    const found: { name: string; left: number; top: number; right: number; bottom: number }[] = [];
    for (const el of document.querySelectorAll('[data-testid],[data-sk-part],[data-sk-block]')) {
      const box = el.getBoundingClientRect();
      const id = el.getAttribute('data-testid');
      const part = el.getAttribute('data-sk-part');
      const block = el.getAttribute('data-sk-block');
      const name = id ?? (part === null ? `block:${block ?? ''}` : `part:${part}`);
      const [left, top] = [
        Math.max(0, Math.round(box.left * ratio)),
        Math.max(0, Math.round(box.top * ratio)),
      ];
      const [right, bottom] = [
        Math.min(wide, Math.round(box.right * ratio)) - 1,
        Math.min(high, Math.round(box.bottom * ratio)) - 1,
      ];
      if (right > left && bottom > top) found.push({ name, left, top, right, bottom });
    }
    return found;
  });
  const area = (p: Part): number => (p.right - p.left) * (p.bottom - p.top);
  return all.length <= MOST ? all : [...all].sort((a, b) => area(b) - area(a)).slice(0, MOST);
}
