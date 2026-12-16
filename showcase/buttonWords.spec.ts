/**
 * @file   showcase/buttonWords.spec.ts
 * @brief  A row of buttons narrower than its words: a word that fits a line stays whole (K186, K177).
 *
 * Responsibility: a kit button never breaks a word that fits the line, breaks one that is longer than
 *                 its room inside the button, and lets none run out of it, at 16 and 32 px root font,
 *                 in every browser the showcase runs in (Firefox ran the word out of a flex item).
 * Depends on:     @playwright/test, ./shipped
 * Source:         new in the kit (K187).
 */
import { expect, test } from '@playwright/test';

import { shipped } from './shipped.js';

for (const font of [16, 32]) {
  test(`a button row breaks only a word longer than the line at ${String(font)} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(
      '<div style="display: flex; flex-wrap: wrap; gap: 8px; width: 250px">' +
        '<button type="button" class="sk-btn">Previous</button>' +
        '<button type="button" class="sk-btn">Next</button></div>' +
        '<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); width: 250px">' +
        '<button type="button" class="sk-btn">Administrationsverwaltung</button></div>',
    );
    // A short flex row that does not wrap: a word that fits is never narrowed to a break.
    await page.evaluate(() => {
      const row = document.createElement('div');
      row.style.cssText = 'display: flex; gap: 8px; width: 360px';
      row.innerHTML = ['Open', 'Hand over', 'End show']
        .map((word) => `<button type="button" class="sk-btn">${word}</button>`)
        .join('');
      document.body.append(row);
    });
    for (const file of ['tokens', 'fit', 'shell', 'components']) {
      // Without the `@import` (fit.css's scroll-box): on a page of its own it cannot resolve.
      await page.addStyleTag({ content: shipped(`css/${file}.css`).replace(/@import[^;]*;/g, '') });
    }
    await page.addStyleTag({
      content: `html { font-size: ${String(font)}px; } body { margin: 0; }`,
    });
    const seen = await page.locator('button').evaluateAll((all) =>
      all.map((b) => {
        const range = document.createRange();
        range.selectNodeContents(b);
        return { runsOut: b.scrollWidth > b.clientWidth + 1, lines: range.getClientRects().length };
      }),
    );
    // No word runs out of its button, whatever its length.
    for (const one of seen) expect(one.runsOut).toBe(false);
    // "Previous" and "Next" fit a line at this room: each on one line (one text box).
    expect([seen[0]?.lines, seen[1]?.lines]).toEqual([1, 1]);
    // The long word breaks: more than one line box.
    expect(seen[2]?.lines).toBeGreaterThan(1);
    // "Open" in the short row (seen[3]) keeps its one word whole on one line.
    expect(seen[3]?.lines).toBe(1);
  });
}

// A rule that makes a kit button flex (the folded Menu button is `display: inline-flex`) still centres
// its text in the height: it sat at the top when `.sk-btn` lost `align-items` (K187).
test('a flex kit button keeps its text centred in a tall box', async ({ page }) => {
  await page.setContent(
    '<button type="button" class="sk-btn" style="display: inline-flex; height: 120px">Menu</button>',
  );
  for (const file of ['tokens', 'fit', 'shell', 'components']) {
    await page.addStyleTag({ content: shipped(`css/${file}.css`).replace(/@import[^;]*;/g, '') });
  }
  const off = await page.locator('button').evaluate((b) => {
    const range = document.createRange();
    range.selectNodeContents(b);
    const box = b.getBoundingClientRect();
    const text = range.getBoundingClientRect();
    return Math.abs(text.top + text.height / 2 - (box.top + box.height / 2));
  });
  expect(off).toBeLessThan(3);
});
