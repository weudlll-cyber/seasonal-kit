/**
 * @file   showcase/ownHeld.spec.ts
 * @brief  A held own row lets nothing of another row show in the gap to the box's edge or in its corners, at every scale (K290).
 *
 * Responsibility: on `?screen=foot`, in the scrolling box `#own-end` with a rounded own row in the middle of its rows,
 *                 the box is scrolled until the row is held at the foot (the next row's top just under the row, inside
 *                 the gap) and until it is held at the head (the row above ends just over the row, inside the gap). In
 *                 each place the picture of the gap, and of the four corners of the row, is one colour, the plate's:
 *                 nothing of the foot shadow, the next row or the row above shows through, at device scales 1, 1.25,
 *                 1.5, 2, 2.5 and 2.625 in the light and the dark theme. At a fraction of a device pixel the row and
 *                 the plate had met at the row's edge and left a line there (Bingo's final result, 1279 x 663 at
 *                 1.5); it fails on a plate that only meets the row.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';

interface Held {
  readonly top: number;
  readonly bottom: number;
  readonly boxTop: number;
  readonly boxBottom: number;
  readonly left: number;
  readonly width: number;
}

// The row's own place in the list, and which row stands just before and after it.
const OWN = 5;

// The scroll positions, in steps of a quarter px, at which the own row is held at `edge` while the neighbour on the
// other side of the gap lies at least partly inside the gap (the neighbour is what would show through).
async function heldAt(page: Page, edge: 'top' | 'bottom'): Promise<number[]> {
  // The hold's two numbers follow the box's scroll by an animation that a frame updates: at the top of the box the foot's
  // reads 1 and stays; past the head's stretch (the foot's is far off) the head's reads 1 and stays. So the scan below
  // starts where the number it needs is 1 and needs no frame between its steps.
  const start = edge === 'top' ? 100 : 0;
  await page.evaluate(async (s) => {
    (document.getElementById('own-end') as HTMLElement).scrollTop = s;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, start);
  return page.evaluate(
    ({ edge: at, own, from }) => {
      const box = document.getElementById('own-end') as HTMLElement;
      const row = document.getElementById(`end-${String(own)}`) as HTMLElement;
      const other = document.getElementById(
        `end-${String(own + (at === 'bottom' ? 1 : -1))}`,
      ) as HTMLElement;
      const found: number[] = [];
      for (let s = from; s < box.scrollHeight; s += 0.25) {
        box.scrollTop = s;
        const b = box.getBoundingClientRect();
        const r = row.getBoundingClientRect();
        const o = other.getBoundingClientRect();
        const held =
          at === 'bottom'
            ? Math.abs(b.bottom - r.bottom - 3) < 0.05
            : Math.abs(r.top - b.top - 3) < 0.05;
        const inGap =
          at === 'bottom'
            ? o.top < b.bottom - 0.2 && o.top > r.bottom + 0.01
            : o.bottom > b.top + 0.2 && o.bottom < r.top - 0.01;
        if (held && inGap) found.push(s);
      }
      return found;
    },
    { edge, own: OWN, from: start },
  );
}

async function measure(page: Page, s: number): Promise<Held> {
  return page.evaluate(async (top) => {
    const box = document.getElementById('own-end') as HTMLElement;
    box.scrollTop = top;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const b = box.getBoundingClientRect();
    const r = (document.getElementById('end-5') as HTMLElement).getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      boxTop: b.top,
      boxBottom: b.bottom,
      left: r.left,
      width: r.width,
    };
  }, s);
}

// Every pixel `points` names in the picture, as [red, green, blue] (device pixels).
async function pixels(
  page: Page,
  points: readonly (readonly [number, number])[],
): Promise<number[][]> {
  const shot = await page.screenshot();
  return page.evaluate(
    async ({ b64, at }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d') as CanvasRenderingContext2D;
      ctx.drawImage(img, 0, 0);
      return at.map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3));
    },
    { b64: shot.toString('base64'), at: points },
  );
}

// The gap's device rows (from the row's edge to the box's last whole row) down the row's middle, and the row's four
// corners one css px inside its bounding box: where the row's rounded shape leaves them uncovered.
function sample(
  h: Held,
  edge: 'top' | 'bottom',
  scale: number,
): { gap: [number, number][]; corners: [number, number][] } {
  const x = Math.round((h.left + h.width / 2) * scale);
  const from = edge === 'bottom' ? h.bottom : h.boxTop;
  const to = edge === 'bottom' ? h.boxBottom : h.top;
  const gap: [number, number][] = [];
  for (let y = Math.ceil(from * scale); y < Math.floor(to * scale); y += 1) gap.push([x, y]);
  const near = (v: number): number => Math.round(v * scale);
  const left = near(h.left + 1);
  const right = near(h.left + h.width - 1) - 1;
  const corners: [number, number][] = [
    [left, near(h.top + 1)],
    [right, near(h.top + 1)],
    [left, near(h.bottom - 1) - 1],
    [right, near(h.bottom - 1) - 1],
  ];
  return { gap, corners };
}

const SCALES = [1, 1.25, 1.5, 2, 2.5, 2.625];

for (const scale of SCALES) {
  for (const theme of ['light', 'dark']) {
    test.describe(`the held own row at device scale ${String(scale)}, ${theme} (K290)`, () => {
      test.use({ deviceScaleFactor: scale });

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
          await page.setViewportSize({ width: 1279, height: 663 });
          await page.goto(`/?screen=foot&theme=${theme}`);
          await page.evaluate((own) => {
            const box = document.getElementById('own-end') as HTMLElement;
            box.querySelector('[data-sk-own]')?.removeAttribute('data-sk-own');
            const row = document.getElementById(`end-${String(own)}`) as HTMLElement;
            row.setAttribute('data-sk-own', '');
            row.style.borderRadius = '10px';
            box.scrollIntoView({ block: 'center' });
          }, OWN);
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
            const { gap, corners } = sample(held, edge, scale);
            const got = await pixels(page, [...gap, ...corners]);
            const reference = got[0] as number[];
            got.forEach((px, i) => {
              const what =
                i < gap.length ? `gap row ${String(i)}` : `corner ${String(i - gap.length)}`;
              expect(
                px.every((v, k) => Math.abs(v - (reference[k] as number)) <= 1),
                `${what} at scroll ${String(s)}: ${px.join(',')} against the plate ${reference.join(',')}`,
              ).toBe(true);
            });
          }
        });
      }
    });
  }
}
