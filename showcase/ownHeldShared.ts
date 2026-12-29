/**
 * @file   showcase/ownHeldShared.ts
 * @brief  What the held-own-row specs share: where the row is held, where it stands and what its pixels are (K290, K292).
 *
 * Responsibility: on `?screen=foot`, the scrolling box `#own-end` and its row `end-5` given the viewer's own mark:
 *                 `heldAt` finds the scroll positions at which that row is held at the head or the foot with its
 *                 neighbour inside the gap, `measure` scrolls there and reads the rectangles, `pixels` reads device
 *                 pixels of a screenshot. Used by ./ownHeld.spec and ./ownHeldLook.spec.
 * Source:         new in the kit (v0.68.0); it was the top of ./ownHeld.spec.
 */
import type { Page } from '@playwright/test';

import { expect } from './csp.js';

export interface Held {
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
export async function heldAt(page: Page, edge: 'top' | 'bottom'): Promise<number[]> {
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

export async function measure(page: Page, s: number): Promise<Held> {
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

// A rectangle of device pixels of the picture.
export interface Area {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

// The picture's pixels of each area, as [red, green, blue, alpha] row after row (device pixels).
// `keep`: a file to keep that very picture in, for a look at what the numbers were read from.
export async function readAreas(
  page: Page,
  list: readonly Area[],
  keep?: string,
): Promise<number[][]> {
  const shot = await page.screenshot(keep ? { path: keep } : {});
  return page.evaluate(
    async ({ b64, at }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      // Many pixel reads: a canvas kept in memory, not on the GPU (Firefox needed minutes per picture otherwise).
      const ctx = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
      ctx.drawImage(img, 0, 0);
      return at.map((a) => [...ctx.getImageData(a.x, a.y, a.w, a.h).data]);
    },
    { b64: shot.toString('base64'), at: list },
  );
}

// Every pixel `points` names in the picture, as [red, green, blue] (device pixels).
export async function pixels(
  page: Page,
  points: readonly (readonly [number, number])[],
  keep?: string,
): Promise<number[][]> {
  const got = await readAreas(
    page,
    points.map(([x, y]) => ({ x, y, w: 1, h: 1 })),
    keep,
  );
  return got.map((px) => px.slice(0, 3));
}

export const SCALES = [1, 1.25, 1.5, 2, 2.5, 2.625];

// The own row of the box, given a look, the box at a fraction of a css px on the page (as in a fitted screen), and the
// rows beside it in a colour that is nothing of the list's ground or card: whatever shows of them is told at once.
export async function prepare(
  page: Page,
  look: Record<string, string>,
  offset = 0,
  theme = 'light',
): Promise<void> {
  await page.setViewportSize({ width: 1279, height: 663 });
  await page.goto(`/?screen=foot&theme=${theme}`);
  await page.evaluate(
    ({ own, style, shift }) => {
      const box = document.getElementById('own-end') as HTMLElement;
      box.querySelector('[data-sk-own]')?.removeAttribute('data-sk-own');
      const row = document.getElementById(`end-${String(own)}`) as HTMLElement;
      row.setAttribute('data-sk-own', '');
      for (const [name, value] of Object.entries(style)) {
        if (name.startsWith('--')) row.style.setProperty(name, value);
        else
          row.style.setProperty(
            name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`),
            value,
          );
      }
      for (const next of [own - 1, own + 1]) {
        const other = document.getElementById(`end-${String(next)}`) as HTMLElement;
        other.style.backgroundImage = 'none';
        other.style.backgroundColor = 'rgb(255, 0, 0)';
        other.style.color = 'rgb(0, 0, 255)';
      }
      box.style.position = 'relative';
      box.style.top = `${String(shift)}px`;
      box.scrollIntoView({ block: 'center' });
    },
    { own: OWN, style: look, shift: offset },
  );
}

// The gap's device rows between the held row and the box's edge, across the columns, are the list's ground. Only the
// device row beside the row may be lighter or darker towards the row's own colour: the row's own edge is drawn to a
// fraction of a pixel (its gradient is not snapped, with no plate at all). A pixel of the rows beside it (red), their
// text (blue) or the foot shadow lies off the line between the two, so it is told at once.
export async function expectGapClean(
  page: Page,
  h: Held,
  where: {
    readonly edge: 'top' | 'bottom';
    readonly scale: number;
    readonly columns: readonly number[];
  },
): Promise<void> {
  const { edge, scale, columns } = where;
  const from = edge === 'bottom' ? h.bottom : h.boxTop;
  const to = edge === 'bottom' ? h.boxBottom : h.top;
  const rows: number[] = [];
  for (let y = Math.ceil(from * scale); y < Math.floor(to * scale); y += 1) rows.push(y);
  // Nearest the row first.
  if (edge === 'top') rows.reverse();
  const card: [number, number] = [
    Math.round((h.left + h.width - 4) * scale),
    Math.round(((edge === 'bottom' ? h.top : h.bottom) + (edge === 'bottom' ? 6 : -6)) * scale),
  ];
  const at: [number, number][] = [card];
  for (const y of rows) for (const x of columns) at.push([x, y]);
  const got = await pixels(page, at);
  const row = got[0] as number[];
  const ground = got[1 + Math.min(1, rows.length - 1) * columns.length] as number[];
  got.slice(1).forEach((px, i) => {
    const beside = Math.floor(i / columns.length) === 0;
    const message = `gap pixel ${(at[i + 1] as number[]).join(',')}: ${px.join(',')} against the ground ${ground.join(',')}`;
    const ok = px.every((v, k) => {
      const g = ground[k] as number;
      if (!beside) return Math.abs(v - g) <= 1;
      const r = row[k] as number;
      return v >= Math.min(g, r) - 2 && v <= Math.max(g, r) + 2;
    });
    expect(ok, message).toBe(true);
  });
}
