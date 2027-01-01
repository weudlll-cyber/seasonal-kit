/**
 * @file   src/testing/reviewSheet.ts
 * @brief  The sheet of a review group: master and branch side by side for every window and theme (picture review, K379).
 *
 * Responsibility: `sheetPages(pairs)` draws one cell for each picture of a group: the master's piece on the left, the
 *                 branch's on the right, cut to the changed region with `PAD` pixels of room, and a bar at the cell's
 *                 left edge (white for the light scheme, black for the dark, cyan for an embedded picture). A piece
 *                 larger than `CELL_W` by `CELL_H` is reduced by a whole factor (the full-size side-by-side image of
 *                 the largest window and of the narrowest phone window is named in the review file for it). The
 *                 cells go left to right in the group's order (the largest window first) in rows up to `SHEET_W`
 *                 wide, and at most `PER_PAGE` cells to a page, so a page stays one picture a person can open. The
 *                 order of the cells is the order of the group's members in `review.md`.
 * Depends on:     ./png (`Raster`), ./reviewDifference (`Region`)
 * Source:         new in the kit (picture review, K379).
 */
import type { Raster } from './png.js';
import type { Region } from './reviewDifference.js';

export interface Pair {
  readonly before: Raster;
  readonly after: Raster;
  readonly region: Region;
  readonly scheme: string;
  readonly mode: string;
}

const PAD = 24;
const CELL_W = 900;
const CELL_H = 700;
const SHEET_W = 3600;
const PER_PAGE = 24;
const GAP = 12;
const BAR = 10;
const BACKDROP = [128, 128, 128, 255];

// The piece of a picture the region and its room take, cut to the picture.
function crop(r: Raster, region: Region): Raster {
  const left = Math.max(0, region.left - PAD);
  const top = Math.max(0, region.top - PAD);
  const right = Math.min(r.width - 1, region.right + PAD);
  const bottom = Math.min(r.height - 1, region.bottom + PAD);
  const [width, height] = [Math.max(1, right - left + 1), Math.max(1, bottom - top + 1)];
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height && top + y < r.height; y += 1) {
    const from = ((top + y) * r.width + left) * 4;
    data.set(r.data.subarray(from, from + Math.min(width, r.width - left) * 4), y * width * 4);
  }
  return { width, height, data };
}

// The mean colour of the square of `factor` pixels whose corner is (x, y) in the picture, cut to the picture.
function meanOf(r: Raster, x: number, y: number, factor: number): number[] {
  const sum = [0, 0, 0, 0];
  let n = 0;
  for (let py = y; py < Math.min(y + factor, r.height); py += 1) {
    for (let px = x; px < Math.min(x + factor, r.width); px += 1) {
      for (let c = 0; c < 4; c += 1)
        sum[c] = (sum[c] ?? 0) + (r.data[(py * r.width + px) * 4 + c] ?? 0);
      n += 1;
    }
  }
  return sum.map((s) => Math.round(s / n));
}

// The picture reduced by a whole factor, each new pixel the mean of its square.
function reduce(r: Raster, factor: number): Raster {
  if (factor <= 1) return r;
  const [width, height] = [Math.ceil(r.width / factor), Math.ceil(r.height / factor)];
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1)
      data.set(meanOf(r, x * factor, y * factor, factor), (y * width + x) * 4);
  }
  return { width, height, data };
}

// The colour of a cell's bar: cyan for an embedded picture, black for the dark scheme, white for the light.
function barColour(pair: Pair): readonly number[] {
  if (pair.mode === 'embedded') return [0, 220, 220, 255];
  return pair.scheme === 'dark' ? [0, 0, 0, 255] : [255, 255, 255, 255];
}

function blit(into: Raster, from: Raster, left: number, top: number): void {
  for (let y = 0; y < from.height && top + y < into.height; y += 1) {
    const room = Math.min(from.width, into.width - left);
    const start = y * from.width * 4;
    into.data.set(from.data.subarray(start, start + room * 4), ((top + y) * into.width + left) * 4);
  }
}

const fill = (r: Raster, colour: readonly number[]): void => {
  for (let i = 0; i < r.width * r.height; i += 1) r.data.set(colour, i * 4);
};

// One cell: the bar, the master's piece, the gap, the branch's piece.
function cell(pair: Pair): Raster {
  const [a, b] = [crop(pair.before, pair.region), crop(pair.after, pair.region)];
  const wide = Math.max(a.width, b.width);
  const high = Math.max(a.height, b.height);
  const factor = Math.max(1, Math.ceil(wide / CELL_W), Math.ceil(high / CELL_H));
  const [x, y] = [reduce(a, factor), reduce(b, factor)];
  const width = BAR + x.width + GAP + y.width;
  const height = Math.max(x.height, y.height);
  const out: Raster = { width, height, data: new Uint8Array(width * height * 4) };
  fill(out, BACKDROP);
  const bar: Raster = { width: BAR, height, data: new Uint8Array(BAR * height * 4) };
  fill(bar, barColour(pair));
  blit(out, bar, 0, 0);
  blit(out, x, BAR, 0);
  blit(out, y, BAR + x.width + GAP, 0);
  return out;
}

// One page: the cells in rows (shelves) no wider than the sheet.
function page(cells: readonly Raster[]): Raster {
  const shelves: Raster[][] = [[]];
  let used = 0;
  for (const c of cells) {
    if (used + c.width > SHEET_W && used > 0) {
      shelves.push([]);
      used = 0;
    }
    shelves[shelves.length - 1]?.push(c);
    used += c.width + GAP;
  }
  const width = Math.max(...shelves.map((s) => s.reduce((n, c) => n + c.width + GAP, 0))) - GAP;
  const heights = shelves.map((s) => Math.max(...s.map((c) => c.height)));
  const height = heights.reduce((n, h) => n + h + GAP, 0) - GAP;
  const sheet: Raster = { width, height, data: new Uint8Array(width * height * 4) };
  fill(sheet, BACKDROP);
  let top = 0;
  shelves.forEach((shelf, i) => {
    let left = 0;
    for (const c of shelf) {
      blit(sheet, c, left, top);
      left += c.width + GAP;
    }
    top += (heights[i] ?? 0) + GAP;
  });
  return sheet;
}

export function sheetPages(pairs: readonly Pair[]): Raster[] {
  const pages: Raster[] = [];
  for (let at = 0; at < pairs.length; at += PER_PAGE) {
    pages.push(page(pairs.slice(at, at + PER_PAGE).map(cell)));
  }
  return pages;
}
