/**
 * @file   showcase/tableOwn.spec.ts
 * @brief  A held own table row is one colour across its whole width, between its cells too (own-row table hairline).
 *
 * Responsibility: on `?screen=table-own` (the box `#own-table`, a table of columns of fractional widths, the own `tr` the
 *                 tenth, the rows beside it red), the row held at the head or the foot has one colour at every device pixel
 *                 of a line through it, above its text: nothing of the rows beside it or of the page shows between its
 *                 cells. Read for a table with separate and one with collapsed borders (Mini Games'), at 1279 x 663 and
 *                 1280 x 630 at the device scales 1.25, 1.5, 2 and 2.625, at three scroll positions of the held range,
 *                 in Chromium, Firefox and WebKit. The line's colour is the one most of it has; no pixel may differ.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';
import { pixels } from './ownHeldShared.js';

// The device scales the games are looked at in and at which a column edge lies at a fraction of a device pixel (1.25,
// 1.5, 2.625) or does not (2): each case reads full pictures, which is slow in Firefox and WebKit.
const SCALES = [1.25, 1.5, 2, 2.625];

const VIEWPORTS = [
  { width: 1279, height: 663 },
  { width: 1280, height: 630 },
];

interface Row {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
}

// The scroll positions, in steps of a quarter px, at which the own row is held at `edge`.
async function held(
  page: import('@playwright/test').Page,
  edge: 'top' | 'bottom',
): Promise<number[]> {
  return page.evaluate(async (at) => {
    const box = document.getElementById('own-table') as HTMLElement;
    const row = document.getElementById('trow-9') as HTMLElement;
    box.scrollTop = at === 'top' ? 400 : 0;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const found: number[] = [];
    // A table row is held flush with the box's edge (no gap); it is held, not at its place, while its place is past it.
    // (the row's own offsetTop moves while it sticks, so its place is read from the row after it)
    const place = (document.getElementById('trow-10') as HTMLElement).offsetTop - row.offsetHeight;
    const from = at === 'top' ? place + 4 : 0;
    const to =
      at === 'top'
        ? box.scrollHeight - box.clientHeight
        : place + row.offsetHeight - box.clientHeight - 4;
    for (let s = from; s <= to; s += 0.25) {
      box.scrollTop = s;
      const b = box.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      if (Math.abs(at === 'bottom' ? b.bottom - r.bottom : r.top - b.top) < 0.05) found.push(s);
    }
    return found;
  }, edge);
}

async function rowAt(page: import('@playwright/test').Page, s: number): Promise<Row> {
  return page.evaluate(async (top) => {
    const box = document.getElementById('own-table') as HTMLElement;
    box.scrollTop = top;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const row = document.getElementById('trow-9') as HTMLElement;
    const r = row.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, width: r.width };
  }, s);
}

// The table's border model: separate (the kit's default) and collapsed (Mini Games' standings).
const MODELS = ['separate', 'collapse'];

for (const model of MODELS)
  for (const vp of VIEWPORTS)
    for (const scale of SCALES) {
      test.describe(`${model} table, ${String(vp.width)} x ${String(vp.height)} at ${String(scale)}`, () => {
        test.use({ deviceScaleFactor: scale, viewport: vp });
        test.describe.configure({ timeout: 300000 });

        for (const edge of ['bottom', 'top'] as const) {
          test(`the held row is its ground between its cells, held at the ${edge}`, async ({
            page,
          }) => {
            await page.goto(`/?screen=table-own&model=${model}&theme=light`);
            await page.locator('#trow-10').waitFor();
            await page.evaluate(() => {
              const box = document.getElementById('own-table') as HTMLElement;
              for (const i of [8, 10]) {
                const tr = document.getElementById(`trow-${String(i)}`) as HTMLElement;
                for (const td of Array.from(tr.children) as HTMLElement[]) {
                  td.style.backgroundColor = 'rgb(255, 0, 0)';
                  td.style.color = 'rgb(0, 0, 255)';
                }
              }
              box.scrollIntoView({ block: 'center' });
            });
            const found = await held(page, edge);
            expect(found.length, 'the row is held somewhere').toBeGreaterThan(0);
            // The first, the middle and the last scroll position of the held range.
            const picks = [0, 1, 2].map(
              (k) => found[Math.floor(((found.length - 1) * k) / 2)] as number,
            );
            for (const s of picks) {
              const r = await rowAt(page, s);
              // A line 1.5 css px inside the row's top, above the text, across its width.
              const y = Math.round((r.top + 1.5) * scale);
              const x0 = Math.ceil((r.left + 1) * scale);
              const x1 = Math.floor((r.left + r.width - 1) * scale);
              const points: [number, number][] = [];
              for (let x = x0; x < x1; x += 1) points.push([x, y]);
              const got = await pixels(page, points);
              // The ground is the colour most of the line has.
              const count = new Map<string, number>();
              for (const px of got) count.set(px.join(','), (count.get(px.join(',')) ?? 0) + 1);
              const ground = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
              const g = ground.split(',').map(Number);
              const bad = got.flatMap((px, i) =>
                px.every((v, k) => v === g[k]) ? [] : [`${String(x0 + i)}:${px.join(',')}`],
              );
              expect(
                bad.slice(0, 12),
                `at scroll ${String(s)}, y ${String(y)}, the ground is ${ground}`,
              ).toEqual([]);
            }
          });
        }
      });
    }
