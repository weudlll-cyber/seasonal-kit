/**
 * @file   showcase/wholeFirst.spec.ts
 * @brief  A whole-rows box is whole from its first painted frame (v0.64.0).
 *
 * Responsibility: on ./WholeRowsScreen (a fitted screen), in every painted frame from the first
 *                 one on (read after the frame's size observers, just before it is drawn), no box shows a part of a row above its foot: not before the box is marked
 *                 as scrolling, not between the sign's strip and the cut, and not after the fit.
 * Depends on:     @playwright/test, ./WholeRowsScreen.tsx
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

const WINDOWS = [
  { width: 1280, height: 630 },
  { width: 1279, height: 663 },
  { width: 1024, height: 600 },
] as const;

for (const size of WINDOWS) {
  test(`no painted frame shows a part of a row at ${String(size.width)}×${String(size.height)}`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const found: string[] = [];
      let frames = 0;
      Object.assign(window, { skFound: found, skFrames: () => frames });
      const look = (): void => {
        for (const box of document.querySelectorAll<HTMLElement>('.sk-scroll-box[id]')) {
          const foot = box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
          for (const row of box.querySelectorAll('li, tbody tr, h3')) {
            const r = row.getBoundingClientRect();
            // A row held back for one frame takes its place and is not seen.
            if (getComputedStyle(row).visibility === 'hidden') continue;
            if (r.top < foot - 1 && r.bottom > foot + 1) {
              found.push(
                `frame ${String(frames)}: ${box.id} ${String(Math.round(foot - r.top))}px`,
              );
            }
          }
        }
        if (document.querySelector('.sk-scroll-box') !== null) frames += 1;
      };
      // What a frame paints is what stands after its size observers: one made anew in each frame's
      // callback is delivered after all those made before it, the kit's among them.
      const tick = (): void => {
        requestAnimationFrame(() => {
          const last = new ResizeObserver(() => {
            last.disconnect();
            look();
          });
          last.observe(document.documentElement);
          tick();
        });
      };
      tick();
    });
    await page.setViewportSize(size);
    await page.goto('/?theme=light&screen=whole-rows&whole=1');
    await page.waitForFunction(
      () => (window as unknown as { skFrames: () => number }).skFrames() >= 20,
    );
    expect(await page.evaluate(() => (window as unknown as { skFound: string[] }).skFound)).toEqual(
      [],
    );
  });
}
