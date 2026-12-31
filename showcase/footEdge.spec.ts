/**
 * @file   showcase/footEdge.spec.ts
 * @brief  A list's foot shadow paints only inside its own box's visible rectangle, at a fractional box edge too (K304, KF-28).
 *
 * Responsibility: on `?screen=dock-foot&held=1`, a list in the docked screen's main column with its own row held at the foot,
 *                 its bottom edge at a fraction of a device pixel (Bingo's final result at 1280 x 630 at 1.5: the edge at
 *                 670.22 device px), at device scales 1, 1.25, 1.5, 2, 2.5 and 2.625: the device rows from the box's edge
 *                 down, across its width and past its corners, are the same with the shadow switched off, with the docked
 *                 column scrolled to a fraction and the screen off the pixel grid. Without the shadow's
 *                 `clip-path` its filtered layer's darkest end reached one or two device pixels below the box, under the
 *                 held row's plate. And the shadow is still at the foot of a box scrolled to the middle of its rows.
 * Source:         new in the kit (v0.69.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { type Area, readAreas } from './ownHeldShared.js';

// The box's bottom edge, in device pixels, ends this far into a device pixel (Bingo's 670.22 is .22).
const FRACTIONS = [0.22, 0.5, 0.78];
// How far the screen is moved off the pixel grid: a fitted screen stands at a fraction of a css px, and so does the
// column the shadow is positioned in.
const SHIFTS = [0, 0.13, 0.37, 0.55, 0.71, 0.9];

interface Box {
  readonly left: number;
  readonly width: number;
  readonly bottom: number;
}

// The screen at the size of the specs, once the box is drawn: WebKit runs the first read before the page has drawn it.
async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?screen=dock-foot&held=1');
  await page.locator('#held').waitFor();
}

// The same area of the page with the shadow on and with it off, as numbers per channel.
async function onAndOff(page: Page, area: Area): Promise<[number[], number[]]> {
  const [on] = await readAreas(page, [area]);
  await page.addStyleTag({ content: '#held::after { display: none !important; }' });
  const [off] = await readAreas(page, [area]);
  return [on as number[], off as number[]];
}

// The box scrolled to `scroll`, the screen `off` px off the grid and the box's height such that its bottom edge lies `f`
// into a device pixel (at scale 1 the edge is a whole pixel wherever the height is whole, so the top moves by the fraction).
async function place(
  page: Page,
  at: { scale: number; fraction: number; off: number },
): Promise<Box> {
  return page.evaluate(
    async ({ s, f, off }) => {
      (document.querySelector('.showcase-fill') as HTMLElement).style.padding =
        `${String(off)}px 0 0 ${String(off * 1.7)}px`;
      (document.querySelector('.sk-docked-main') as HTMLElement).scrollTop = 30 + off;
      const box = document.getElementById('held') as HTMLElement;
      const top = box.getBoundingClientRect().top;
      box.style.height = `${String((Math.floor((top + 100) * s) + f) / s - top)}px`;
      box.scrollTop = 0;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const r = box.getBoundingClientRect();
      return { left: r.left, width: r.width, bottom: r.bottom };
    },
    { s: at.scale, f: at.fraction, off: at.off },
  );
}

for (const scale of [1, 1.25, 1.5, 2, 2.5, 2.625]) {
  test.describe(`the foot shadow at a fractional box edge at device scale ${String(scale)}`, () => {
    test.use({ deviceScaleFactor: scale });
    test.describe.configure({ timeout: 90000 });

    test('is at the foot of a box scrolled to the middle of its rows', async ({ page }) => {
      await open(page);
      const at = await page.evaluate(async () => {
        // The own row is not held here: it would lie over the shadow, as it does.
        document.getElementById('held-5')?.removeAttribute('data-sk-own');
        const box = document.getElementById('held') as HTMLElement;
        box.scrollTop = 100;
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = box.getBoundingClientRect();
        return { left: r.left, width: r.width, bottom: r.bottom };
      });
      const foot = {
        x: Math.floor((at.left + 40) * scale),
        y: Math.floor((at.bottom - 6) * scale),
        w: Math.floor((at.width - 80) * scale),
        h: 1,
      };
      const [on, off] = await onAndOff(page, foot);
      const most = Math.max(...on.map((v, i) => Math.abs(v - (off[i] as number))));
      expect(most, 'the shadow darkens the rows at the box’s foot').toBeGreaterThan(8);
    });

    for (const [fraction, shift] of FRACTIONS.flatMap((f) => SHIFTS.map((s) => [f, s] as const))) {
      test(`stays inside the box, the edge at .${String(Math.round(fraction * 100))} of a device pixel, the screen ${String(shift)} px off the grid`, async ({
        page,
      }) => {
        await open(page);
        const at = await place(page, { scale, fraction, off: shift });
        // Four device rows wholly below the box's edge (the box clips at a whole device pixel, and a row it keeps is its
        // own), from a little outside its left edge to a little past its right one: the corners are in it.
        const y = Math.ceil(at.bottom * scale);
        const area = {
          x: Math.floor(at.left * scale) - 4,
          y,
          w: Math.ceil(at.width * scale) + 8,
          h: 4,
        };
        const [on, off] = await onAndOff(page, area);
        const diffs = on.map((v, i) => Math.abs(v - (off[i] as number)));
        const bad = diffs.flatMap((d, i) => {
          if (d <= 1) return [];
          const px = Math.floor(i / 4);
          return [
            `device ${String(area.x + (px % area.w))},${String(y + Math.floor(px / area.w))}`,
          ];
        });
        expect(
          bad.slice(0, 6),
          `the box's edge is at device ${String(at.bottom * scale)}: ${String(bad.length)} values differ with the shadow on, by up to ${String(Math.max(...diffs))} levels`,
        ).toEqual([]);
      });
    }
  });
}
