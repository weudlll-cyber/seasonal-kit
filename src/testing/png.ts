/**
 * @file   src/testing/png.ts
 * @brief  A PNG reader and writer for the compare tool: 8-bit RGB or RGBA, nothing else (K140).
 *
 * Responsibility: `decodePng` reads what a browser's screenshot is (8 bits per channel, RGB or RGBA,
 *                 not interlaced, all five scanline filters) into RGBA pixels, and `encodePng`
 *                 writes RGBA pixels as a PNG; both with Node's own zlib, so the kit takes no
 *                 dependency for images. Anything else (palette, 16 bits, interlaced) is refused
 *                 with a sentence, never guessed at.
 * Depends on:     node:zlib
 * Source:         new in the kit (K140); the format is the W3C PNG specification, second edition.
 */
import { deflateSync, inflateSync } from 'node:zlib';

export interface Raster {
  readonly width: number;
  readonly height: number;
  // RGBA, row by row, four bytes a pixel.
  readonly data: Uint8Array;
}

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Buffer): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

export function encodePng(raster: Raster): Buffer {
  const { width, height, data } = raster;
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  // 8 bits, colour type 6 (RGBA), deflate, adaptive filtering, not interlaced.
  header.set([8, 6, 0, 0, 0], 8);
  const stride = width * 4;
  const lines = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    // Filter 0 (none) in front of each row.
    lines.set(data.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(lines)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const paeth = (a: number, b: number, c: number): number => {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
};

// One scanline's filter taken off, in place; `up` is the unfiltered line above (zeros for the first).
function unfilter(kind: number, line: Uint8Array, up: Uint8Array, bpp: number): void {
  for (let i = 0; i < line.length; i += 1) {
    const left = i >= bpp ? (line[i - bpp] ?? 0) : 0;
    const above = up[i] ?? 0;
    const corner = i >= bpp ? (up[i - bpp] ?? 0) : 0;
    const base = [0, left, above, (left + above) >> 1, paeth(left, above, corner)][kind] ?? 0;
    line[i] = ((line[i] ?? 0) + base) & 0xff;
  }
}

interface Header {
  readonly width: number;
  readonly height: number;
  readonly channels: number;
}

function headerOf(body: Buffer): Header {
  const [depth, colour, , , interlace] = [body[8], body[9], body[10], body[11], body[12]];
  if (depth !== 8 || (colour !== 2 && colour !== 6) || interlace !== 0) {
    throw new Error('the compare tool reads 8-bit RGB and RGBA PNGs that are not interlaced');
  }
  return {
    width: body.readUInt32BE(0),
    height: body.readUInt32BE(4),
    channels: colour === 6 ? 4 : 3,
  };
}

export function decodePng(png: Buffer): Raster {
  if (!png.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  let header: Header | undefined;
  const parts: Buffer[] = [];
  for (let at = 8; at + 8 <= png.length;) {
    const length = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') header = headerOf(body);
    if (type === 'IDAT') parts.push(body);
    at += 12 + length;
  }
  if (header === undefined) throw new Error('not a PNG: no header');
  const { width, height, channels } = header;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(parts));
  const data = new Uint8Array(width * height * 4).fill(255);
  let up: Uint8Array = new Uint8Array(stride);
  for (let y = 0; y < height; y += 1) {
    const line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    unfilter(raw[y * (stride + 1)] ?? 0, line, up, channels);
    for (let x = 0; x < width; x += 1) {
      for (let c = 0; c < channels; c += 1)
        data[(y * width + x) * 4 + c] = line[x * channels + c] ?? 0;
    }
    up = line;
  }
  return { width, height, data };
}
