/**
 * @file   showcase/resultNames.spec.ts
 * @brief  In a result a name breaks only where it is longer than its line (v0.64.0, K177).
 *
 * Responsibility: on ./NamesScreen's result, a game's own rows and table are put into the placings:
 *                 a two-word name stands on as many lines as it has words at most, never broken
 *                 inside one, and a 30-character single word, too long for its line, breaks rather
 *                 than run wide.
 * Depends on:     @playwright/test, ./NamesScreen, ./screens
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { WIDE_PLAYER } from './NamesScreen.js';
import { settled } from './screens.js';

const WINDOWS = [
  { width: 1280, height: 630 },
  { width: 1279, height: 663 },
  { width: 390, height: 844 },
];
const TWO = 'Maximiliane Oberman';
const SAID = 'was the first to find the hidden number after five guesses';

const game = (name: string): string =>
  `<div class="row"><span>${SAID}</span><span class="who">${name}</span></div>` +
  `<table class="rows"><tr><td>1.</td><td class="who">${name}</td><td>${SAID}</td><td>1250</td></tr></table>`;
const ROWS = '.row{display:flex;gap:8px;max-width:260px} .rows{width:100%;max-width:260px}';

// Words of a name broken in two, and how far the result runs wider than itself.
const read = (page: Page) =>
  page.evaluate(() => {
    let broken = 0;
    for (const who of document.querySelectorAll('.who')) {
      const node = who.firstChild as Text;
      let top = 0;
      for (let i = 0; i < node.length; i += 1) {
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const at = range.getBoundingClientRect().top;
        if (i > 0 && node.data[i - 1] !== ' ' && node.data[i] !== ' ' && at > top + 4) broken += 1;
        top = at;
      }
    }
    const places = document.querySelector('.sk-result-places');
    return { broken, wide: (places?.scrollWidth ?? 0) - (places?.clientWidth ?? 0) };
  });

async function open(page: Page, size: { width: number; height: number }, name: string) {
  await page.setViewportSize(size);
  await page.goto('/?screen=names&theme=light&result=1');
  await settled(page);
  await page.addStyleTag({ content: ROWS });
  await page.evaluate((html) => {
    document.querySelector('.sk-result-places')?.insertAdjacentHTML('afterbegin', html);
  }, game(name));
}

for (const size of WINDOWS) {
  const at = `${String(size.width)}×${String(size.height)}`;
  test(`a two-word name in a game’s rows stays in whole words at ${at}`, async ({ page }) => {
    await open(page, size, TWO);
    await expect.poll(() => read(page)).toEqual({ broken: 0, wide: 0 });
  });

  test(`a single word longer than its line breaks, and nothing runs wide, at ${at}`, async ({
    page,
  }) => {
    await open(page, size, WIDE_PLAYER);
    await expect.poll(async () => (await read(page)).wide).toBeLessThanOrEqual(1);
  });
}
