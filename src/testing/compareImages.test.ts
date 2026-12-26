/**
 * @file   src/testing/compareImages.test.ts
 * @brief  The pixel comparison of the compare tool (K140).
 *
 * Responsibility: identical pictures are unchanged; a faint fringe (anti-aliasing) and a stray pixel
 *                 are unchanged; a box that moved is changed, with the box round the change and its
 *                 outline drawn in both halves of the side-by-side picture; pictures of two sizes
 *                 are changed; the thresholds are the documented ones.
 * Depends on:     vitest
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { compareImages, MIN_PIXELS, PIXEL_DELTA } from './compareImages.js';
import { decodePng, encodePng, type Raster } from './png.js';

// A white picture with a dark box in it, and optionally pixels set by hand.
function picture(width: number, height: number, box?: [number, number, number, number]): Raster {
  const data = new Uint8Array(width * height * 4).fill(255);
  if (box !== undefined) {
    const [left, top, w, h] = box;
    for (let y = top; y < top + h; y += 1) {
      for (let x = left; x < left + w; x += 1) data.set([20, 40, 60, 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

const png = (r: Raster): Buffer => encodePng(r);
const at = (r: Raster, x: number, y: number): number[] => [
  ...r.data.subarray((y * r.width + x) * 4, (y * r.width + x) * 4 + 4),
];

describe('compareImages', () => {
  it('finds identical pictures unchanged', () => {
    const same = compareImages(
      png(picture(100, 80, [10, 10, 30, 20])),
      png(picture(100, 80, [10, 10, 30, 20])),
    );
    expect(same).toMatchObject({ changed: false, pixels: 0, box: null, sideBySide: null });
  });

  it('tolerates a faint fringe and a stray pixel', () => {
    const before = picture(100, 80, [10, 10, 30, 20]);
    const fringe = picture(100, 80, [10, 10, 30, 20]);
    // The edge row of the box a little lighter (as far as the delta), and a few pixels far off.
    for (let x = 10; x < 40; x += 1) {
      fringe.data.set([20 + PIXEL_DELTA, 40, 60, 255], (10 * 100 + x) * 4);
    }
    for (let i = 0; i < MIN_PIXELS - 1; i += 1) fringe.data.set([0, 0, 0, 255], (60 * 100 + i) * 4);
    expect(compareImages(png(before), png(fringe)).changed).toBe(false);
  });

  it('finds a box that moved changed, with the change boxed and outlined in both halves', () => {
    const result = compareImages(
      png(picture(200, 100, [20, 20, 40, 30])),
      png(picture(200, 100, [60, 20, 40, 30])),
    );
    expect(result.changed).toBe(true);
    // The box round both places the box was in, with its margin, inside the picture.
    expect(result.box).toEqual({ left: 16, top: 16, right: 103, bottom: 53 });
    const both = decodePng(result.sideBySide ?? Buffer.alloc(0));
    expect([both.width, both.height]).toEqual([200 + 24 + 200, 100]);
    // The outline is magenta on the old side and on the new side (24 px gap, 200 px picture).
    expect(at(both, 16, 30)).toEqual([255, 0, 255, 255]);
    expect(at(both, 224 + 16, 30)).toEqual([255, 0, 255, 255]);
    // The old picture's pixels are kept where nothing is outlined.
    expect(at(both, 25, 25)).toEqual([20, 40, 60, 255]);
  });

  it('finds pictures of two sizes changed, the whole of each outlined', () => {
    const result = compareImages(png(picture(100, 80)), png(picture(120, 90)));
    expect(result).toMatchObject({ changed: true, box: null });
    const both = decodePng(result.sideBySide ?? Buffer.alloc(0));
    expect([both.width, both.height]).toEqual([100 + 24 + 120, 90]);
    expect(at(both, 0, 0)).toEqual([255, 0, 255, 255]);
    expect(at(both, 124, 0)).toEqual([255, 0, 255, 255]);
  });
});

describe('compareImages, a small picture', () => {
  it('draws the outline of a picture smaller than it only as far as the picture goes', () => {
    // 5 x 4: the box covers it all and its 3 px outline is wider than the picture is high.
    const result = compareImages(png(picture(5, 4)), png(picture(5, 4, [0, 0, 5, 4])));
    const both = decodePng(result.sideBySide ?? Buffer.alloc(0));
    expect(result.changed).toBe(true);
    expect([both.width, both.height]).toEqual([5 + 24 + 5, 4]);
    expect(at(both, 0, 0)).toEqual([255, 0, 255, 255]);
    expect(at(both, 4, 3)).toEqual([255, 0, 255, 255]);
  });

  it('counts a single large change that is at least the least number of pixels', () => {
    const edge = picture(60, 60, [0, 0, 6, 6]);
    expect(compareImages(png(picture(60, 60)), png(edge))).toMatchObject({
      changed: true,
      pixels: 36,
    });
  });
});
