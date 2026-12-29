/**
 * @file   showcase/ownCorners.ts
 * @brief  What the held-own-row specs read of the row's four corners: every device pixel of the corner areas of the row
 *         plus its gap that is not the row (v0.68.0, K303, KF-27).
 *
 * Responsibility: `expectCornersClean` reads the picture of the page once and checks, in each of the four corner areas
 *                 of the rectangle that is the held row plus its gap to the scroller's edge, every device pixel that lies
 *                 off the row's own shape (square or rounded, its radius given) by more than two device pixels (its edge is drawn to a fraction): it is the
 *                 list's ground, not a pixel of a row beside it, of its text or of the foot shadow. Round 4's specs read a
 *                 column down the gap's middle and the row's corners one css px inside its box, and so never the gap's
 *                 outer corners, where a plate that is a ring of a rounded row's own shape leaves a small area uncovered
 *                 (about 4 x 2 css px at a radius of 10 px): this reads that area.
 *                 `expectSidesKept` reads, at both sides of the row, the device pixel just past the plate's reach (the gap plus
 *                 1 px, `--sk-own-reach`) at three heights of the row: it is what the box's padding shows 20 px out, not
 *                 the list's ground (K305, KF-29: the plate's sideways copies, moved by the row's corner, painted the ground
 *                 up to the radius further out, into the game's frame beside the list).
 *                 Used by ./ownOpened.spec and ./ownHeld.spec.
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect } from './csp.js';
import { type Area, pixels, readAreas } from './ownHeldShared.js';

export interface Rows {
  readonly left: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
  // The scroller's (or the box's) inner edges the row is held against, in viewport px.
  readonly edgeTop: number;
  readonly edgeBottom: number;
}

// How far (levels per channel) a pixel off the row may lie from the ground.
const GROUND_LEVELS = 2;

// How far a corner area reaches from its corner of the rectangle, besides the row's radius (css px): the gap and a margin.
const REACH = 8;

// The signed distance (css px) from a point to a rounded rectangle: negative inside, zero at the edge.
function distance(rect: Rows, radius: number, x: number, y: number): number {
  const hx = rect.width / 2;
  const hy = (rect.bottom - rect.top) / 2;
  const qx = Math.abs(x - (rect.left + hx)) - (hx - radius);
  const qy = Math.abs(y - (rect.top + hy)) - (hy - radius);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

// The four corner areas of the row plus its gap, in device px: squares of the radius plus REACH at its corners.
function cornerAreas(rows: Rows, edge: 'top' | 'bottom', scale: number, radius: number): Area[] {
  const side = radius + REACH;
  const [y0, y1] = edge === 'bottom' ? [rows.top, rows.edgeBottom] : [rows.edgeTop, rows.bottom];
  const x1 = rows.left + rows.width;
  const dev = (v: number): number => Math.round(v * scale);
  const size = Math.max(1, dev(side));
  const [l, r] = [dev(rows.left), dev(x1) - size];
  const [t, b] = [dev(y0), dev(y1) - size];
  return [
    { x: l, y: t, w: size, h: size },
    { x: r, y: t, w: size, h: size },
    { x: l, y: b, w: size, h: size },
    { x: r, y: b, w: size, h: size },
  ];
}

// Every device pixel of the four corner areas that lies off the row by more than two device pixels is the list's ground.
// The ground is read from a pixel of the gap beside the row's middle unless the caller has it.
export async function expectCornersClean(
  page: Page,
  rows: Rows,
  at: {
    readonly edge: 'top' | 'bottom';
    readonly scale: number;
    readonly radius: number;
    readonly scroll: number;
    readonly ground?: readonly number[];
    readonly keep?: string;
  },
): Promise<void> {
  const { edge, scale, radius } = at;
  const list = cornerAreas(rows, edge, scale, radius);
  const mid = Math.round((rows.left + rows.width / 2) * scale);
  const gapY =
    edge === 'bottom' ? Math.round(rows.bottom * scale) + 2 : Math.round(rows.top * scale) - 3;
  const data = await readAreas(page, [...list, { x: mid, y: gapY, w: 1, h: 1 }], at.keep);
  const ground = at.ground ?? (data[4] as number[]).slice(0, 3);
  // The rectangle's side at the row starts a device pixel and a half in: the row's own edge pixel is the row's, and the
  // own row's band over the rows above (held at the foot) ends on it at a fraction of a pixel (1.25: 27.5 device px).
  const edgePixel = 1.5 / scale;
  const [y0, y1] =
    edge === 'bottom'
      ? [rows.top + edgePixel, rows.edgeBottom]
      : [rows.edgeTop, rows.bottom - edgePixel];
  const x1 = rows.left + rows.width;
  const names = ['top left', 'top right', 'bottom left', 'bottom right'];
  list.forEach((a, n) => {
    const px = data[n] as number[];
    const bad: string[] = [];
    for (let j = 0; j < a.h; j += 1)
      for (let i = 0; i < a.w; i += 1) {
        const [x, y] = [(a.x + i + 0.5) / scale, (a.y + j + 0.5) / scale];
        // Only the device pixels that lie whole inside the rectangle of the row plus its gap (the box clips at a whole
        // device pixel: the one that is part gap, part beyond the edge, belongs to the page), and only off the row's
        // own shape by more than two device pixels.
        if (a.x + i < Math.ceil(rows.left * scale) || a.x + i + 1 > Math.floor(x1 * scale))
          continue;
        if (a.y + j < Math.ceil(y0 * scale) || a.y + j + 1 > Math.floor(y1 * scale)) continue;
        if (distance(rows, radius, x, y) <= 2 / scale) continue;
        const k = (j * a.w + i) * 4;
        const got = px.slice(k, k + 3);
        if (got.some((v, c) => Math.abs(v - (ground[c] ?? 0)) > GROUND_LEVELS))
          bad.push(`${String(a.x + i)},${String(a.y + j)}: ${got.join(',')}`);
      }
    expect(
      bad,
      `the ${names[n] ?? ''} corner of the row plus its gap, at scroll ${String(at.scroll)}, against the ground ${ground.join(',')}: ${String(bad.length)} pixels off it (the first: ${bad.slice(0, 3).join(' | ')}); the row at ${[rows.left, rows.top, rows.width, rows.bottom - rows.top].join(' ')}`,
    ).toHaveLength(0);
  });
}

// How far (levels per channel) two pixels of the box's padding may lie from each other: the page's gradient shows through
// the padding (WebKit: up to 4 levels). The list's ground, which a plate reaching that far would paint, lies 12 or more off.
const PADDING_LEVELS = 8;

// The plate reaches at most `reach` css px (the gap plus 1 px) past the row at each side, at the row's top, middle and foot
// (the corners are where the plate's copies lie): the first device pixel wholly past that reach, left and right, shows what the
// box's padding shows 20 px out. The box has padding of at least 24 px at each side.
export async function expectSidesKept(
  page: Page,
  rows: Rows,
  at: { readonly scale: number; readonly scroll: number; readonly reach: number },
): Promise<void> {
  const { scale, reach } = at;
  const x1 = rows.left + rows.width;
  const outLeft = Math.floor((rows.left - reach) * scale) - 1;
  const outRight = Math.ceil((x1 + reach) * scale);
  const farLeft = Math.round((rows.left - 20) * scale);
  const farRight = Math.round((x1 + 20) * scale);
  const ys = [rows.top + 1.5, (rows.top + rows.bottom) / 2, rows.bottom - 1.5].map((y) =>
    Math.floor(y * scale),
  );
  const points = ys.flatMap((y): [number, number][] => [
    [outLeft, y],
    [farLeft, y],
    [outRight, y],
    [farRight, y],
  ]);
  const got = await pixels(page, points);
  ys.forEach((y, n) => {
    const [l, fl, r, fr] = got.slice(n * 4, n * 4 + 4) as [number[], number[], number[], number[]];
    const same = (a: number[], b: number[]): boolean =>
      a.every((v, k) => Math.abs(v - (b[k] ?? 0)) <= PADDING_LEVELS);
    expect(
      same(l, fl),
      `left of the row at device row ${String(y)}, scroll ${String(at.scroll)}: the pixel at ${String(outLeft)} is ${l.join(',')}, 20 css px out ${fl.join(',')}: the plate reaches past ${String(reach)} px`,
    ).toBe(true);
    expect(
      same(r, fr),
      `right of the row at device row ${String(y)}, scroll ${String(at.scroll)}: the pixel at ${String(outRight)} is ${r.join(',')}, 20 css px out ${fr.join(',')}: the plate reaches past ${String(reach)} px`,
    ).toBe(true);
  });
}
