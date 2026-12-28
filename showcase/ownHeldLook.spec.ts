/**
 * @file   showcase/ownHeldLook.spec.ts
 * @brief  A held own row keeps its own look to its last device row, and the gap shows no text of the next row (K292, KF-18).
 *
 * Responsibility: on `?screen=foot` (the box `#own-end`), (1) a row with a look of its own, as Bingo's: a fill and a 3 px
 *                 bar at its left, square, held at the head or the foot, has the same device pixels as the same row at
 *                 its own place at the same fraction of a device pixel, at scales 1, 1.25, 1.5, 2, 2.5 and 2.625. Its
 *                 first and last painted device row may differ by one from its place's: a held row's gradient is drawn to
 *                 a fraction of a pixel, up to a device row off its rectangle (the same with no plate at all). The
 *                 plate that lay over the row painted the ground over the row's first and last 2 px (Bingo's grey fill
 *                 and blue bar stopped short), two device rows at scale 1 and more above. (2) At
 *                 1279 x 663 at 1.5, the caller's final result in Bingo, the row held at the foot at every fraction
 *                 the box's own place and the scroll can have: across the whole width of the gap no text of the next
 *                 row shows under it.
 *                 A bar drawn as an inset box-shadow, given as `--sk-own-shadow` (Bingo's standings, Mini Games'
 *                 rows), is checked the same way: it must look the same held and at its own place.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { expectGapClean, heldAt, measure, pixels, prepare, SCALES } from './ownHeldShared.js';

// A row with its own look, as Bingo's: a fill and a 3 px bar at its left, both painted by the game on the row itself.
// The bar is a gradient (Bingo's result rows) or an inset box-shadow (Bingo's standings, Mini Games' rows).
const LOOKS: Record<string, Record<string, string>> = {
  gradient: {
    backgroundImage: 'linear-gradient(#2563eb, #2563eb), linear-gradient(#cfd4dc, #cfd4dc)',
    backgroundSize: '3px 100%, 100% 100%',
    backgroundRepeat: 'no-repeat',
  },
  'inset shadow': {
    backgroundImage: 'linear-gradient(#cfd4dc, #cfd4dc)',
    '--sk-own-shadow': 'inset 3px 0 0 #2563eb',
  },
};

// Device rows read beyond the row's rectangle at each end.
const REACH = 4;

// The pixels `pixels` read for several columns one after the other, as one array of rows per column.
function columns(all: number[][], count: number): number[][][] {
  const each = all.length / count;
  return Array.from({ length: count }, (_, c) => all.slice(c * each, (c + 1) * each));
}

// The first and last row (index) of a column that is the bar's blue, in full or in a blend that still leans to it.
function extent(column: readonly number[][]): [number, number] {
  const blue = (px: number[]): boolean =>
    Math.abs((px[0] as number) - 37) < 60 &&
    Math.abs((px[1] as number) - 99) < 60 &&
    Math.abs((px[2] as number) - 235) < 30;
  const at = column.flatMap((px, i) => (blue(px) ? [i] : []));
  return [at[0] ?? -1, at[at.length - 1] ?? -1];
}

// One pixel of one column's rows.
const at = (all: number[][][], c: number, i: number): number[] => all[c]?.[i] ?? [];

const NO_WEBKIT_LINUX = 'WebKit on Linux runs no scroll-driven animation';

// A scroll position at which the row stands at its own place, well inside the box, with its top at the same fraction
// of a device pixel as `phase` (the held row's): the same row, drawn without the hold.
async function samePhase(page: Page, scale: number, phase: number): Promise<number> {
  return page.evaluate(
    ({ sc, ph }) => {
      const box = document.getElementById('own-end') as HTMLElement;
      const row = document.getElementById('end-5') as HTMLElement;
      for (let s = 0; s < box.scrollHeight; s += 0.25) {
        box.scrollTop = s;
        const b = box.getBoundingClientRect();
        const r = row.getBoundingClientRect();
        const f = (r.top * sc) % 1;
        const d = Math.min(Math.abs(f - ph), 1 - Math.abs(f - ph));
        if (r.top > b.top + 40 && r.bottom < b.bottom - 40 && d < 0.02) return s;
      }
      return -1;
    },
    { sc: scale, ph: phase },
  );
}

for (const [kind, look] of Object.entries(LOOKS))
  for (const scale of SCALES) {
    test.describe(`the held own row's own look, bar as ${kind}, at device scale ${String(scale)} (K292)`, () => {
      test.use({ deviceScaleFactor: scale });
      test.describe.configure({ timeout: 150000 });

      for (const edge of ['bottom', 'top'] as const) {
        test(`is the same as at its own place, held at the ${edge}`, async ({
          page,
          browserName,
        }) => {
          test.skip(browserName === 'webkit' && process.platform === 'linux', NO_WEBKIT_LINUX);
          // Square, so that no corner is in the compared pixels; and the text clear of the compared columns: a glyph's
          // edge snaps on its own, not with the row.
          await prepare(page, { ...look, borderRadius: '0', paddingLeft: '40px' });
          const found = await heldAt(page, edge);
          expect(found.length, 'the row is held somewhere').toBeGreaterThan(0);
          for (const s of [found[0], found[found.length - 1]] as number[]) {
            const held = await measure(page, s);
            const phase = (held.top * scale) % 1;
            const y0 = Math.round(held.top * scale);
            const y1 = Math.round(held.bottom * scale);
            // The bar, the fill beside it, and the fill at the right end, down the row and a few device rows beyond it
            // (the browser paints a held row up to a device row off its rectangle).
            const xs = [
              Math.floor(held.left * scale) + 1,
              Math.round((held.left + 5) * scale),
              Math.round((held.left + held.width - 3) * scale),
            ];
            const column = (dy: number): [number, number][] =>
              xs.flatMap((x) =>
                Array.from({ length: y1 - y0 + 2 * REACH }, (_, i): [number, number] => [
                  x,
                  y0 - REACH + i + dy,
                ]),
              );
            const got = columns(await pixels(page, column(0)), xs.length);
            const place = await samePhase(page, scale, phase);
            expect(place, 'the same row at its own place, same fraction').toBeGreaterThanOrEqual(0);
            const dy = Math.round((await measure(page, place)).top * scale) - y0;
            const want = columns(await pixels(page, column(dy)), xs.length);
            // Where the bar's colour begins and ends: the row's painted rows. A plate over the row's ends takes rows off.
            const [held0, held1] = extent(got[0] as number[][]);
            const [place0, place1] = extent(want[0] as number[][]);
            const where = `at scroll ${String(s)}: the bar spans ${String(held0)} to ${String(held1)} held, ${String(place0)} to ${String(place1)} at its place`;
            expect(Math.abs(held0 - place0), `its first row ${where}`).toBeLessThanOrEqual(1);
            expect(Math.abs(held1 - place1), `its last row ${where}`).toBeLessThanOrEqual(1);
            // The rows between the edges are the same, in every column: the fill, the bar and the right end.
            for (let c = 0; c < xs.length; c += 1)
              for (let i = Math.max(held0, place0) + 2; i <= Math.min(held1, place1) - 2; i += 1)
                expect(
                  at(got, c, i).every((v, k) => Math.abs(v - (at(want, c, i)[k] ?? 0)) <= 2),
                  `column ${String(c)}, row ${String(i)} ${where}: ${at(got, c, i).join(',')} against ${at(want, c, i).join(',')}`,
                ).toBe(true);
          }
        });
      }
    });
  }

// The box's place on the page (a fraction of a css px), as the fit leaves it.
const SHIFTS = [0, 0.17, 0.33, 0.5, 0.67, 0.83];

test.describe("the held own row in the caller's final result, 1279 x 663 at 1.5 (K292)", () => {
  test.use({ deviceScaleFactor: 1.5 });

  test('shows nothing of the next row in the gap at the foot, at every fraction', async ({
    page,
    browserName,
  }) => {
    test.setTimeout(240000);
    test.skip(browserName === 'webkit' && process.platform === 'linux', NO_WEBKIT_LINUX);
    for (const shift of SHIFTS) {
      await prepare(page, { borderRadius: '6px' }, shift);
      const found = await heldAt(page, 'bottom');
      expect(found.length, `the row is held at a shift of ${String(shift)}`).toBeGreaterThan(0);
      for (const s of [
        found[0],
        found[Math.floor(found.length / 2)],
        found[found.length - 1],
      ] as number[]) {
        const h = await measure(page, s);
        // Across the row's width: a glyph of the next row is anywhere along it.
        const columns: number[] = [];
        for (let x = Math.round((h.left + 12) * 1.5); x < (h.left + h.width - 12) * 1.5; x += 7)
          columns.push(x);
        await expectGapClean(page, h, { edge: 'bottom', scale: 1.5, columns });
      }
    }
  });
});
