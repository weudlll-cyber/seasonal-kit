/**
 * @file   showcase/ownHeld.spec.ts
 * @brief  A held own row lets nothing of another row show in the gap to the box's edge or in its corners, at every scale (K290).
 *
 * Responsibility: on `?screen=foot`, in the scrolling box `#own-end` with a rounded own row in the middle of its rows
 *                 (the rows beside it red, their text blue), the box is scrolled until the row is held at the foot (the
 *                 next row's top just under the row, inside the gap) and until it is held at the head (the row above
 *                 ends just over the row, inside the gap). In each place the picture of the gap, and of the four
 *                 corners of the row, is the list's ground: nothing of the foot shadow, the next row or the row above
 *                 shows through, at device scales 1, 1.25, 1.5, 2, 2.5 and 2.625 in the light and the dark theme (the
 *                 device row beside the row may lean towards the row's own colour: its own edge is drawn to a fraction
 *                 of a pixel). At a fraction of a device pixel the row and a plate that only met it had left a line
 *                 there (Bingo's final result, 1279 x 663 at 1.5).
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';
import {
  expectGapClean,
  type Held,
  heldAt,
  measure,
  pixels,
  prepare,
  SCALES,
} from './ownHeldShared.js';

// The row's four corners one css px inside its bounding box: where the row's rounded shape leaves them uncovered.
function corners(h: Held, scale: number): [number, number][] {
  const near = (v: number): number => Math.round(v * scale);
  const left = near(h.left + 1);
  const right = near(h.left + h.width - 1) - 1;
  return [
    [left, near(h.top + 1)],
    [right, near(h.top + 1)],
    [left, near(h.bottom - 1) - 1],
    [right, near(h.bottom - 1) - 1],
  ];
}

for (const scale of SCALES) {
  for (const theme of ['light', 'dark']) {
    test.describe(`the held own row at device scale ${String(scale)}, ${theme} (K290)`, () => {
      test.use({ deviceScaleFactor: scale });
      test.describe.configure({ timeout: 150000 });

      for (const edge of ['bottom', 'top'] as const) {
        test(`leaves nothing of another row in the gap or the corners, held at the ${edge}`, async ({
          page,
          browserName,
        }) => {
          // The hold follows the box's scroll by a scroll-driven animation: WebKit on Linux runs none (ownRow.spec.ts).
          test.skip(
            browserName === 'webkit' && process.platform === 'linux',
            'WebKit on Linux runs no scroll-driven animation',
          );
          await prepare(page, { borderRadius: '10px' }, 0, theme);
          const found = await heldAt(page, edge);
          expect(
            found.length,
            'the row is held with its neighbour inside the gap somewhere',
          ).toBeGreaterThan(0);
          // First, middle and last of the scroll positions found: the row sits at another fraction of a device pixel in each.
          const picks = [
            found[0],
            found[Math.floor(found.length / 2)],
            found[found.length - 1],
          ] as number[];
          for (const s of picks) {
            const held = await measure(page, s);
            const x = Math.round((held.left + held.width / 2) * scale);
            await expectGapClean(page, held, { edge, scale, columns: [x] });
            // The corners are the ground the gap is: one device row inside the gap, down the row's middle.
            const y =
              Math.round((edge === 'bottom' ? held.bottom : held.top) * scale) +
              (edge === 'bottom' ? 1 : -2);
            const [ground, ...rest] = await pixels(page, [[x, y], ...corners(held, scale)]);
            rest.forEach((px, i) => {
              expect(
                px.every((v, k) => Math.abs(v - ((ground as number[])[k] ?? 0)) <= 1),
                `corner ${String(i)} at scroll ${String(s)}: ${px.join(',')} against the ground ${(ground as number[]).join(',')}`,
              ).toBe(true);
            });
          }
        });
      }
    });
  }
}
