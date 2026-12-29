/**
 * @file   showcase/footEdge.spec.ts
 * @brief  A list's foot shadow paints only inside its own box's visible rectangle, at a fractional box edge too (K304, KF-28).
 *
 * Responsibility: on `?screen=dock-foot&held=1`, a list in the docked screen's main column with its own row held at the foot,
 *                 its bottom edge at a fraction of a device pixel (Bingo's final result at 1280 x 630 at 1.5: the edge at
 *                 670.22 device px), at device scales 1, 1.25, 1.5, 2, 2.5 and 2.625: the device rows from the box's edge
 *                 down, across its width and past its corners, are the same with the shadow switched off. The shadow's
 *                 box was out of the list's own clip, so its darkest end reached a device pixel below the box and below
 *                 the held row's plate.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';
import { readAreas } from './ownHeldShared.js';

// The box's bottom edge, in device pixels, ends this far into a device pixel (Bingo's 670.22 is .22).
const FRACTIONS = [0.22, 0.5, 0.78];
// How far the screen is moved off the pixel grid: a fitted screen stands at a fraction of a css px, and so does the
// column the shadow is positioned in.
const SHIFTS = [0, 0.13, 0.37, 0.55, 0.71, 0.9];

for (const scale of [1, 1.25, 1.5, 2, 2.5, 2.625]) {
  test.describe(`the foot shadow at a fractional box edge at device scale ${String(scale)}`, () => {
    test.use({ deviceScaleFactor: scale });
    test.describe.configure({ timeout: 90000 });

    for (const [fraction, shift] of FRACTIONS.flatMap((f) => SHIFTS.map((s) => [f, s] as const))) {
      test(`stays inside the box, the edge at .${String(Math.round(fraction * 100))} of a device pixel, the screen ${String(shift)} px off the grid`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1280, height: 630 });
        await page.goto('/?screen=dock-foot&held=1');
        const at = await page.evaluate(
          async ({ s, f, off }) => {
            (document.querySelector('.showcase-fill') as HTMLElement).style.padding =
              `${String(off)}px 0 0 ${String(off * 1.7)}px`;
            const main = document.querySelector('.sk-docked-main') as HTMLElement;
            main.scrollTop = 30 + off;
            const box = document.getElementById('held') as HTMLElement;
            // The height that puts the bottom edge `f` into a device pixel; at scale 1 the edge is a whole pixel
            // wherever the height is whole, so the top is moved by the fraction instead.
            const top = box.getBoundingClientRect().top;
            const want = (Math.floor((top + 100) * s) + f) / s;
            box.style.height = `${String(want - top)}px`;
            box.scrollTop = 0;
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const r = box.getBoundingClientRect();
            return { left: r.left, width: r.width, bottom: r.bottom };
          },
          { s: scale, f: fraction, off: shift },
        );
        // Four device rows below the box's edge, from a little outside its left edge
        // to a little past its right one: the corners are in it.
        // Rows that lie wholly below the box's edge (the box clips at a whole device pixel, and a row it keeps is its own).
        const y = Math.ceil(at.bottom * scale);
        const area = {
          x: Math.floor(at.left * scale) - 4,
          y,
          w: Math.ceil(at.width * scale) + 8,
          h: 4,
        };
        const [on] = await readAreas(page, [area]);
        await page.addStyleTag({ content: '#held::after { display: none !important; }' });
        const [off] = await readAreas(page, [area]);
        const bad: string[] = [];
        (on as number[]).forEach((v, i) => {
          if (Math.abs(v - ((off as number[])[i] as number)) > 1) {
            const px = Math.floor(i / 4);
            bad.push(
              `device ${String(area.x + (px % area.w))},${String(y + Math.floor(px / area.w))}`,
            );
          }
        });
        expect(
          bad.slice(0, 6),
          `the box's edge is at device ${String(at.bottom * scale)}: ${String(bad.length)} pixels differ with the shadow on`,
        ).toEqual([]);
      });
    }
  });
}
