/**
 * @file   src/testing/png.test.ts
 * @brief  The compare tool's PNG reader and writer (K140).
 *
 * Responsibility: what is written is read back pixel for pixel; an RGB picture and each of the five
 *                 scanline filters are read as a browser writes them; what is not a PNG, and what
 *                 is a PNG of another kind (palette, 16 bits, interlaced), is refused with a
 *                 sentence.
 * Depends on:     vitest, node:zlib
 * Source:         new in the kit.
 */
import { deflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { decodePng, encodePng } from './png.js';

// A PNG of the given colour type and bit depth made by hand: `lines` are filtered scanlines.
interface Shape {
  readonly width: number;
  readonly height: number;
  readonly colour: number;
  readonly depth?: number;
  readonly interlace?: number;
}

function handmade(
  { width, height, colour, depth = 8, interlace = 0 }: Shape,
  lines: number[][],
): Buffer {
  const chunk = (type: string, body: Buffer): Buffer => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    // The reader does not check the checksum, so none is made here.
    return Buffer.concat([head, body, Buffer.alloc(4)]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([depth, colour, 0, 0, interlace], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from(lines.flat()))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('encodePng and decodePng', () => {
  it('give back the pixels that were written', () => {
    const data = Uint8Array.from({ length: 3 * 2 * 4 }, (_, i) => (i * 37) % 256);
    const back = decodePng(encodePng({ width: 3, height: 2, data }));
    expect([back.width, back.height]).toEqual([3, 2]);
    expect([...back.data]).toEqual([...data]);
  });

  it('reads an RGB picture as opaque RGBA', () => {
    const back = decodePng(
      handmade({ width: 2, height: 1, colour: 2 }, [[0, 10, 20, 30, 40, 50, 60]]),
    );
    expect([...back.data]).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
  });

  it.each([0, 1, 2, 3, 4])('takes off scanline filter %i', (kind) => {
    const rows = [
      [10, 20, 30, 40, 50, 60],
      [11, 25, 33, 90, 55, 66],
    ];
    const paeth = (l: number, u: number, d: number): number => {
      const p = l + u - d;
      const [pl, pu, pd] = [Math.abs(p - l), Math.abs(p - u), Math.abs(p - d)];
      return pl <= pu && pl <= pd ? l : pu <= pd ? u : d;
    };
    // The second row filtered the way the specification says, against the first.
    const filtered = (rows[1] ?? []).map((value, i) => {
      const left = i >= 3 ? (rows[1]?.[i - 3] ?? 0) : 0;
      const up = rows[0]?.[i] ?? 0;
      const corner = i >= 3 ? (rows[0]?.[i - 3] ?? 0) : 0;
      const base = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][kind] ?? 0;
      return (value - base + 256) % 256;
    });
    const back = decodePng(
      handmade({ width: 2, height: 2, colour: 2 }, [
        [0, ...(rows[0] ?? [])],
        [kind, ...filtered],
      ]),
    );
    expect([...back.data.subarray(8)]).toEqual([11, 25, 33, 255, 90, 55, 66, 255]);
  });

  it('refuses what is not a PNG, and PNGs of another kind', () => {
    expect(() => decodePng(Buffer.from('not a picture'))).toThrow('not a PNG');
    expect(() => decodePng(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toThrow('no header');
    expect(() => decodePng(handmade({ width: 1, height: 1, colour: 3 }, [[0, 0]]))).toThrow(
      '8-bit RGB and RGBA',
    );
    expect(() =>
      decodePng(handmade({ width: 1, height: 1, colour: 2, depth: 16 }, [[0, 0, 0, 0]])),
    ).toThrow('8-bit RGB and RGBA');
    expect(() =>
      decodePng(handmade({ width: 1, height: 1, colour: 2, interlace: 1 }, [[0, 0, 0, 0]])),
    ).toThrow('8-bit RGB and RGBA');
  });
});
