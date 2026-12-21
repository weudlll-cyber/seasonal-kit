/**
 * @file   showcase/wholeRowsScroll.spec.ts
 * @brief  A list moves only by the user, in a real browser (v0.66.8, BACKLOG 180).
 *
 * Responsibility: on ./WholeRowsScreen at the owner's display scales (1.5 and 2, where Chromium gives a
 *                 wheel over a box's border to nobody): five wheel steps 70 ms apart leave the box where the
 *                 last one put it, frame by frame (no scrollTop, height or hidden-row change after the user
 *                 stops); the wheel over the middle and over the strip both reach the true end of the box;
 *                 a scroll leaves no row hidden by the kit.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit; the faults were measured by Bingo at kit v0.66.6.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const WINDOWS = [
  { width: 1279, height: 663, scale: 1.5 },
  { width: 390, height: 844, scale: 2 },
] as const;

// What the box shows and has: where it stands, how high its view is, and how many rows the kit hides.
const state = (page: Page, id: string): Promise<string> =>
  page
    .locator(`#${id}`)
    .evaluate((box) =>
      [
        box.scrollTop,
        box.clientHeight,
        box.style.getPropertyValue('--sk-scroll-cut'),
        box.querySelectorAll('[style*="visibility"]').length,
      ].join('/'),
    );

// Frames of the box's state for `ms` after the last step; the set of states it passes through.
const watched = (page: Page, id: string, ms: number): Promise<string[]> =>
  page.locator(`#${id}`).evaluate(
    (box, span) =>
      new Promise<string[]>((done) => {
        const seen: string[] = [];
        const start = performance.now();
        const look = (): void => {
          const now = [
            box.scrollTop,
            box.clientHeight,
            box.querySelectorAll('[style*="visibility"]').length,
          ].join('/');
          if (seen[seen.length - 1] !== now) seen.push(now);
          if (performance.now() - start < span) requestAnimationFrame(look);
          else done(seen);
        };
        look();
      }),
    ms,
  );

for (const size of WINDOWS) {
  const name = `${String(size.width)} x ${String(size.height)} at ${String(size.scale)}`;
  test.describe(name, () => {
    test.use({ viewport: size, deviceScaleFactor: size.scale });

    test('five wheel steps, then nothing: the box stands where the user left it', async ({
      page,
    }) => {
      await page.goto('/?theme=light&screen=whole-rows&column=1');
      await settled(page);
      const at = await page.locator('#above').boundingBox();
      if (at === null) throw new Error('no box');
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 3);
      for (let step = 0; step < 5; step += 1) {
        await page.mouse.wheel(0, 100);
        await page.waitForTimeout(70);
      }
      const stops = await watched(page, 'above', 1500);
      // The last frame of the scroll and nothing after it: at most the states of the scroll itself,
      // all with the height the box had at its first frame and no hidden row.
      const tail = stops.slice(-2).map((s) => s.split('/'));
      expect(new Set(stops.map((s) => s.split('/')[1])).size).toBe(1);
      expect(new Set(stops.map((s) => s.split('/')[2])).size).toBe(1);
      expect(tail.at(-1)?.[2]).toBe('0');
      const last = await state(page, 'above');
      await page.waitForTimeout(500);
      expect(await state(page, 'above')).toBe(last);
    });

    test('one wheel step over the strip moves the box as far as one over the rows', async ({
      page,
    }) => {
      await page.goto('/?theme=light&screen=whole-rows&column=1');
      await settled(page);
      const at = await page.locator('#above').boundingBox();
      if (at === null) throw new Error('no box');
      const moved: number[] = [];
      for (const y of [at.y + at.height / 2, at.y + at.height - 4]) {
        await page.locator('#above').evaluate((box) => {
          box.scrollTop = 0;
        });
        await page.mouse.move(at.x + at.width / 2, y);
        await page.mouse.wheel(0, 100);
        await page.waitForTimeout(400);
        moved.push(await page.locator('#above').evaluate((box) => box.scrollTop));
      }
      expect(moved[0]).toBeGreaterThan(0);
      expect(moved[1]).toBe(moved[0]);
    });
  });

  test.describe(`${name}, the page and the end`, () => {
    test.use({ viewport: size, deviceScaleFactor: size.scale });

    test('a list that does not scroll gives the wheel to the page, whatever the game set', async ({
      page,
    }) => {
      await page.goto('/?theme=light&screen=whole-rows&whole=1');
      await settled(page);
      // `#even` fits at this window; the game says `contain`, and the page under it is taller than the window.
      await expect(page.locator('#even')).toHaveAttribute('data-sk-scrolls', 'false');
      await page.evaluate(() => {
        const spacer = document.createElement('div');
        spacer.style.height = '3000px';
        document.body.append(spacer);
        document.documentElement.style.overflowY = 'auto';
        const box = document.getElementById('even');
        if (box !== null) box.style.overscrollBehavior = 'contain';
      });
      const at = await page.locator('#even').boundingBox();
      if (at === null) throw new Error('no box');
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(400);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    });

    test('the wheel over the middle and over the strip each reach the true end', async ({
      page,
    }) => {
      await page.goto('/?theme=light&screen=whole-rows&column=1');
      await settled(page);
      const at = await page.locator('#above').boundingBox();
      if (at === null) throw new Error('no box');
      expect(
        await page.locator('#above').evaluate((box) => box.scrollHeight - box.clientHeight),
      ).toBeGreaterThan(100);
      for (const y of [at.y + at.height / 2, at.y + at.height - 4]) {
        await page.locator('#above').evaluate((box) => {
          box.scrollTop = 0;
        });
        await page.waitForTimeout(300);
        await page.mouse.move(at.x + at.width / 2, y);
        for (let step = 0; step < 120; step += 1) await page.mouse.wheel(0, 100);
        await page.waitForTimeout(500);
        const end = await page
          .locator('#above')
          .evaluate((box) => box.scrollHeight - box.clientHeight);
        const top = await page.locator('#above').evaluate((box) => box.scrollTop);
        expect(Math.abs(top - end)).toBeLessThanOrEqual(1);
      }
    });
  });
}
