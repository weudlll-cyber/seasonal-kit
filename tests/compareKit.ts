/**
 * @file   tests/compareKit.ts
 * @brief  Test helper for the `sk-compare` tests: a picture with a box in it, and a game's own
 *         `seasonalKit` settings.
 *
 * Responsibility: `shot(left)` is a white 100x60 picture with a dark box at `left`, as two runs of
 *                 a screen would give when the box moved; `gameConfigFor(base)` is the `seasonalKit`
 *                 entry of a game's package.json (Cases, port 5480, its folder under `base`). Used
 *                 by src/testing/compareCommand.test.ts, compareFolder.test.ts and
 *                 compareRun.test.ts, which each had a copy.
 * Depends on:     ../src/testing/png, node:path
 * Source:         new in the kit.
 */
import { join } from 'node:path';

import { encodePng } from '../src/testing/png.js';

export const shot = (left: number): Buffer => {
  const data = new Uint8Array(100 * 60 * 4).fill(255);
  for (let y = 10; y < 30; y += 1) {
    for (let x = left; x < left + 30; x += 1) data.set([10, 30, 50, 255], (y * 100 + x) * 4);
  }
  return encodePng({ width: 100, height: 60, data });
};

export const gameConfigFor = (base: string): { game: string; port: number; folder: string } => ({
  game: 'cases',
  port: 5480,
  folder: join(base, 'cases'),
});
