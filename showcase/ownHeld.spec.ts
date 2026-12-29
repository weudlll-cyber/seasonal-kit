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
 *                 there (Bingo's final result, 1279 x 663 at 1.5). Since K303 (KF-27) the row is square, 10 px and 16 px
 *                 rounded, and the corners are the four corner areas of the row plus its gap, every device pixel of them
 *                 off the row's own shape (./ownCorners.ts), not four pixels one css px inside the row's box.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { expectCornersClean, expectSidesKept } from './ownCorners.js';
import { expectGapClean, heldAt, measure, prepare, SCALES } from './ownHeldShared.js';

// What one scroll position of the held row is read for: the gap, the sides and the four corners.
async function readHeld(
  page: Page,
  at: {
    edge: 'top' | 'bottom';
    scale: number;
    radius: number;
    theme: string;
    scroll: number;
  },
): Promise<void> {
  const { edge, scale, radius, theme, scroll } = at;
  const held = await measure(page, scroll);
  const x = Math.round((held.left + held.width / 2) * scale);
  await expectGapClean(page, held, { edge, scale, columns: [x] });
  const rows = { ...held, edgeTop: held.boxTop, edgeBottom: held.boxBottom };
  // The plate reaches no further than the gap plus 1 px past the row at each side (K305, KF-29).
  await expectSidesKept(page, rows, { scale, scroll, reach: 4 });
  // The four corner areas of the row plus its gap, off the row's own shape, are the ground the gap is (K303, KF-27; round 4
  // read four pixels one css px inside the row's box, which are the row itself where it is square, and the gap's outer
  // corners not at all). SK_CORNER_SHOTS=<folder> keeps the picture the pixels are read from, for a look at it.
  const shots = process.env['SK_CORNER_SHOTS'];
  const keep = shots
    ? `${shots}/box-r${String(radius)}-${theme}-${String(scale)}-${edge}-scroll-${String(scroll)}.png`
    : undefined;
  await expectCornersClean(page, rows, { edge, scale, radius, scroll, ...(keep ? { keep } : {}) });
}

// The own row's roundings: square, Mini Games' 10 px and 14 px and a 16 px one (the row is 40 px high, so 16 is a corner) (K303, KF-27, K305, KF-29).
const RADII = [0, 10, 14, 16];

for (const radius of RADII)
  for (const scale of SCALES) {
    for (const theme of ['light', 'dark']) {
      test.describe(`the held own row, radius ${String(radius)} px, at device scale ${String(scale)}, ${theme} (K290, K303)`, () => {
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
            // The row's text stands clear of its rounded corners, as a game's row has padding: text is not clipped by them.
            await prepare(
              page,
              { borderRadius: `${String(radius)}px`, height: '40px', padding: '0 24px' },
              0,
              theme,
            );
            // Side padding of 24 px, as a game's list has: what the plate paints beside the row shows there (K305, KF-29).
            await page.evaluate(() => {
              (document.getElementById('own-end') as HTMLElement).style.padding = '0 24px';
            });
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
              await readHeld(page, { edge, scale, radius, theme, scroll: s });
            }
          });
        }
      });
    }
  }
