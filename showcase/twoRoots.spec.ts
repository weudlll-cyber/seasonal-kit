/**
 * @file   showcase/twoRoots.spec.ts
 * @brief  Two fitted roots on one page settle, and stay settled, once their content and the window are still (K293, KF-22).
 *
 * Responsibility: on `?screen=two-roots`, the kit's StartCard and a second fitted root (a registration board with a list
 *                 of its own) in one docked screen, as Seasonal Cases builds its start screen: at 1024 x 600 and 1920 x
 *                 950, with a root font of 16 and of 32 px, after the page has been still for a moment no element
 *                 carries `data-sk-fit-pending` or `data-sk-fitting`, and none of the two roots writes a mark or its
 *                 scale for 1.5 s. Before the fix the roots answered each other once a frame without end (each set and
 *                 removed both marks about 290 times in 6 s, the Sweep's "still moving after 5 s: the fit"). A real
 *                 change still fits both: a new window size and new content in either root refit, and settle again.
 *                 With the second root left out (`?board=0`) the page is as still as before.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

const SIZES = [
  { width: 1024, height: 600 },
  { width: 1920, height: 950 },
];

// Writes of a fit's marks, as the page makes them in `ms`: every change of a mark or a scale on any element.
async function writes(page: Page, ms: number): Promise<string[]> {
  return page.evaluate(
    (span) =>
      new Promise<string[]>((done) => {
        const seen: string[] = [];
        const watch = new MutationObserver((records) => {
          for (const r of records) {
            const el = r.target as HTMLElement;
            seen.push(`${el.className.split(' ')[0] ?? el.tagName} ${r.attributeName ?? ''}`);
          }
        });
        watch.observe(document.body, {
          attributes: true,
          subtree: true,
          attributeFilter: [
            'data-sk-fit-pending',
            'data-sk-fitting',
            'data-sk-fit',
            'data-sk-fit-scale',
          ],
        });
        setTimeout(() => {
          watch.disconnect();
          done(seen);
        }, span);
      }),
    ms,
  );
}

// What a change asks for has run (a late look of a list, a font, a frame) and the page is still, then the writes of 1 s.
async function stillWrites(page: Page): Promise<string[]> {
  await still(page);
  await page.waitForTimeout(800);
  return writes(page, 1000);
}

// Waits for the page to be still: no element has the pending mark for 300 ms running (at most 6 s).
async function still(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      new Promise<boolean>((done) => {
        const pending = (): boolean =>
          document.querySelector('[data-sk-fit-pending], [data-sk-fitting]') !== null;
        if (pending()) {
          done(false);
          return;
        }
        setTimeout(() => {
          done(!pending());
        }, 300);
      }),
    undefined,
    { timeout: 6000, polling: 350 },
  );
}

for (const size of SIZES) {
  for (const root of [16, 32]) {
    test(`the two roots settle at ${String(size.width)} x ${String(size.height)}, root font ${String(root)} px`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto('/?screen=two-roots');
      await page.evaluate((px) => {
        document.documentElement.style.fontSize = `${String(px)}px`;
        document.dispatchEvent(new Event('sk-root-font'));
      }, root);
      // Let whatever the change asked for run, then the page must be still and stay so.
      await page.waitForTimeout(2000);
      expect(await writes(page, 1500), 'no mark or scale is written while nothing changes').toEqual(
        [],
      );
      expect(
        await page.locator('[data-sk-fit-pending], [data-sk-fitting]').count(),
        'no root is pending or fitting',
      ).toBe(0);
    });
  }
}

test('a new window size and new content in either root settle again, and the card holds its content', async ({
  page,
}) => {
  await page.setViewportSize(SIZES[0] as { width: number; height: number });
  await page.goto('/?screen=two-roots');
  await page.waitForTimeout(1500);
  const cardFits = (): Promise<boolean> =>
    page.evaluate(() => {
      const card = document.querySelector('section.sk-start-card') as HTMLElement;
      return card.scrollHeight <= card.clientHeight;
    });
  expect(await cardFits(), 'the card holds its content').toBe(true);
  await page.setViewportSize(SIZES[1] as { width: number; height: number });
  expect(await stillWrites(page), 'the page is still at the new window size').toEqual([]);
  expect(await cardFits(), 'and the card holds its content').toBe(true);
  // New content in the start card: a lot more facts.
  await page.evaluate(() => {
    const facts = document.querySelector('.sk-start-facts') as HTMLElement;
    for (let i = 0; i < 12; i += 1) {
      const li = document.createElement('li');
      li.textContent = `Another fact that takes a line of its own ${String(i)}`;
      facts.append(li);
    }
  });
  expect(await stillWrites(page), 'still, with the new facts').toEqual([]);
  // New content in the board: a notice over the list.
  await page.evaluate(() => {
    const board = document.querySelector('.board-screen') as HTMLElement;
    const h = document.createElement('p');
    h.textContent = 'A long notice that the board has to make room for. '.repeat(14);
    board.prepend(h);
  });
  expect(await stillWrites(page), 'and still, with the board’s notice').toEqual([]);
});

// The case's own size: 1280 x 630 at 1.5, where the card was left over its box (a screen of the card's own grid row).
test.describe('the start card at 1280 x 630, device scale 1.5', () => {
  test.use({ deviceScaleFactor: 1.5 });

  test('holds its content once the board has settled its least height', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto('/?screen=two-roots&joins=7');
    await page.waitForTimeout(2000);
    const over = await page.evaluate(() => {
      const card = document.querySelector('section.sk-start-card') as HTMLElement;
      return card.scrollHeight - card.clientHeight;
    });
    expect(over, 'the card’s content is not over its box').toBeLessThanOrEqual(0);
    expect(await writes(page, 1000), 'and nothing is written').toEqual([]);
  });
});

test('with the second root left out the page is as still', async ({ page }) => {
  await page.setViewportSize(SIZES[0] as { width: number; height: number });
  await page.goto('/?screen=two-roots&board=0');
  await page.waitForTimeout(2000);
  expect(await writes(page, 1500)).toEqual([]);
});
