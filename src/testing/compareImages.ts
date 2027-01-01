/**
 * @file   src/testing/compareImages.ts
 * @brief  Two screenshots of one screen, old kit against new: changed or not, and where (K140).
 *
 * Responsibility: `compareImages(old, new)` decodes both PNGs and counts the pixels that differ.
 *                 A pixel differs where any colour channel is more than `PIXEL_DELTA` (48 of 255)
 *                 away: the faint fringe that anti-aliasing and font smoothing leave on a glyph's
 *                 edge is under it. The screen is changed where the sizes differ or at least
 *                 `MIN_PIXELS` (16) pixels differ: a stray pixel or two is not. Both numbers are
 *                 the tool's, documented here and in docs/tools/sk-compare.md; nothing the owner sets. For a
 *                 changed screen it answers one image, the old on the left and the new on the
 *                 right, with the box around the changed pixels outlined in both
 *                 (`OUTLINE_PX` thick, magenta, `MARGIN` pixels of room). The box is one box for
 *                 all changed pixels, not one for each.
 * Depends on:     ./png
 * Source:         new in the kit (K140).
 */
import { decodePng, encodePng, type Raster } from './png.js';
import { classify, type Difference, type Region } from './reviewDifference.js';

export const PIXEL_DELTA = 48;
export const MIN_PIXELS = 16;
const OUTLINE_PX = 3;
const MARGIN = 4;
const GAP = 24;
const OUTLINE: readonly number[] = [255, 0, 255, 255];
const BACKDROP: readonly number[] = [128, 128, 128, 255];

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Comparison {
  readonly changed: boolean;
  // How many pixels differ (all of them where the sizes differ).
  readonly pixels: number;
  readonly box: Box | null;
  // Where the change is, for the review: the box, or where the taller picture goes on past the shorter.
  readonly region: Region | null;
  // What kind of change it is (./reviewDifference); null where nothing changed.
  readonly difference: Difference | null;
  // The new picture's size.
  readonly picture: { readonly width: number; readonly height: number };
  // The old and the new side by side, outlined; null where nothing changed.
  readonly sideBySide: Buffer | null;
}

const differs = (a: Raster, b: Raster, at: number): boolean => {
  for (let c = 0; c < 3; c += 1) {
    if (Math.abs((a.data[at + c] ?? 0) - (b.data[at + c] ?? 0)) > PIXEL_DELTA) return true;
  }
  return false;
};

// The box round the pixels that differ, and how many there are, for two pictures of one size.
function changedArea(a: Raster, b: Raster): { pixels: number; box: Box | null } {
  let [left, top, right, bottom, pixels] = [a.width, a.height, -1, -1, 0];
  for (let y = 0; y < a.height; y += 1) {
    for (let x = 0; x < a.width; x += 1) {
      if (!differs(a, b, (y * a.width + x) * 4)) continue;
      pixels += 1;
      [left, top, right, bottom] = [
        Math.min(left, x),
        Math.min(top, y),
        Math.max(right, x),
        Math.max(bottom, y),
      ];
    }
  }
  if (pixels === 0) return { pixels, box: null };
  return {
    pixels,
    box: {
      left: Math.max(0, left - MARGIN),
      top: Math.max(0, top - MARGIN),
      right: Math.min(a.width - 1, right + MARGIN),
      bottom: Math.min(a.height - 1, bottom + MARGIN),
    },
  };
}

function paint(into: Raster, x: number, y: number, colour: readonly number[]): void {
  if (x < 0 || y < 0 || x >= into.width || y >= into.height) return;
  into.data.set(colour, (y * into.width + x) * 4);
}

// The picture copied into `into` at an offset, and the box round it drawn, if there is one.
function place(into: Raster, from: Raster, offset: number, box: Box | null): void {
  for (let y = 0; y < from.height; y += 1) {
    const row = from.data.subarray(y * from.width * 4, (y + 1) * from.width * 4);
    into.data.set(row, (y * into.width + offset) * 4);
  }
  if (box === null) return;
  for (let t = 0; t < OUTLINE_PX; t += 1) {
    for (let x = box.left; x <= box.right; x += 1) {
      paint(into, offset + x, box.top + t, OUTLINE);
      paint(into, offset + x, box.bottom - t, OUTLINE);
    }
    for (let y = box.top; y <= box.bottom; y += 1) {
      paint(into, offset + box.left + t, y, OUTLINE);
      paint(into, offset + box.right - t, y, OUTLINE);
    }
  }
}

function sideBySide(a: Raster, b: Raster, box: Box | null): Buffer {
  const width = a.width + GAP + b.width;
  const height = Math.max(a.height, b.height);
  const both: Raster = { width, height, data: new Uint8Array(width * height * 4) };
  for (let i = 0; i < width * height; i += 1) both.data.set(BACKDROP, i * 4);
  const whole = (r: Raster): Box => ({ left: 0, top: 0, right: r.width - 1, bottom: r.height - 1 });
  // Where the sizes differ the whole of each is the changed area.
  place(both, a, 0, box ?? whole(a));
  place(both, b, a.width + GAP, box ?? whole(b));
  return encodePng(both);
}

export function compareImages(oldPng: Buffer, newPng: Buffer): Comparison {
  const [a, b] = [decodePng(oldPng), decodePng(newPng)];
  if (a.width !== b.width || a.height !== b.height) {
    return {
      changed: true,
      pixels: Math.max(a.width * a.height, b.width * b.height),
      box: null,
      region: {
        left: 0,
        top: Math.max(0, Math.min(a.height, b.height) - 1),
        right: Math.max(a.width, b.width) - 1,
        bottom: Math.max(a.height, b.height) - 1,
      },
      difference: 'size',
      picture: { width: b.width, height: b.height },
      sideBySide: sideBySide(a, b, null),
    };
  }
  const { pixels, box } = changedArea(a, b);
  if (pixels < MIN_PIXELS || box === null) {
    return {
      changed: false,
      pixels,
      box: null,
      region: null,
      difference: null,
      picture: { width: b.width, height: b.height },
      sideBySide: null,
    };
  }
  return {
    changed: true,
    pixels,
    box,
    region: box,
    difference: classify(a, b, box),
    picture: { width: b.width, height: b.height },
    sideBySide: sideBySide(a, b, box),
  };
}
