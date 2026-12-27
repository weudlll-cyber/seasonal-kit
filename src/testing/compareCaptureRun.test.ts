/**
 * @file   src/testing/compareCaptureRun.test.ts
 * @brief  The compare capture's walk over screens and sizes, on a stand-in page (K140).
 *
 * Responsibility: `captureScreens` sets each window (a size at 1.5 through the protocol, back to 1
 *                 after it), opens the screen, moves the fixed clock where the screen asks, takes two
 *                 pictures a moment apart and writes the first where they match; records a screen that
 *                 does not open, or that changes by itself, as not comparable with the reason; refuses
 *                 an empty list. The page, the network wait, the motion wait and the theme are stood in:
 *                 a real browser is showcase/compare.spec.ts.
 * Depends on:     vitest, node:fs, node:os
 * Source:         new in the kit.
 */
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { encodePng } from './png.js';
import type { SweepScreen } from './sweep.js';

vi.mock('./compareIdle.js', () => ({
  watchNetwork: () => ({ quiet: () => Promise.resolve(), stop: () => undefined }),
}));
vi.mock('./sweepMotion.js', () => ({ motionEnded: () => Promise.resolve() }));
vi.mock('./screens.js', async (original) => ({
  ...(await original<typeof import('./screens.js')>()),
  applyTheme: () => Promise.resolve(),
}));

const { captureScreens } = await import('./compareCapture.js');

const white = (): Buffer =>
  encodePng({ width: 40, height: 40, data: new Uint8Array(40 * 40 * 4).fill(255) });
const dark = (): Buffer =>
  encodePng({ width: 40, height: 40, data: new Uint8Array(40 * 40 * 4).fill(0) });

// A page that records what it is told, and answers `shots` one after the other.
function stand(shots: Buffer[]) {
  const said: string[] = [];
  const sent: object[] = [];
  const page = {
    setViewportSize: (s: { width: number; height: number }) => {
      said.push(`size ${String(s.width)}x${String(s.height)}`);
      return Promise.resolve();
    },
    clock: {
      setFixedTime: (at: Date) => {
        said.push(`clock ${at.toISOString()}`);
        return Promise.resolve();
      },
    },
    context: () => ({
      newCDPSession: () =>
        Promise.resolve({
          send: (_: string, params: object) => {
            sent.push(params);
            return Promise.resolve();
          },
        }),
    }),
    evaluate: () => Promise.resolve(),
    locator: () => ({}),
    screenshot: () => Promise.resolve(shots.shift() ?? white()),
    waitForTimeout: () => Promise.resolve(),
  };
  return { page: page as unknown as Page, said, sent };
}

const folders: string[] = [];
const out = (): string => {
  const folder = mkdtempSync(join(tmpdir(), 'sk-capture-'));
  folders.push(folder);
  return folder;
};

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

const screen = (more: Partial<SweepScreen> = {}): SweepScreen => ({
  name: 'Round Result',
  open: () => Promise.resolve(),
  ...more,
});

const small = { width: 300, height: 200 };
const scaled = { width: 300, height: 200, scale: 1.5 };

describe('captureScreens', () => {
  it('writes the first picture where two a moment apart match, and moves the clock on request', async () => {
    const folder = out();
    const { page, said, sent } = stand([white(), white()]);
    const entries = await captureScreens(page, [screen({ advanceClockMs: 6000 })], {
      out: folder,
      sizes: [small],
    });
    expect(entries).toEqual([
      { screen: 'Round Result', size: '300x200', file: 'round-result__300x200.png' },
    ]);
    expect(readFileSync(join(folder, 'round-result__300x200.png')).length).toBeGreaterThan(0);
    expect(said).toContain('clock 2026-01-15T12:00:06.000Z');
    // A size at 1 needs no protocol call before a ratio was ever set.
    expect(sent).toEqual([]);
  });

  it('sets a ratio of 1.5 through the protocol, and the ratio back to 1 after it', async () => {
    const { page, sent } = stand([white(), white(), white(), white()]);
    await captureScreens(page, [screen()], { out: out(), sizes: [scaled, small] });
    const ratios = sent.map((p) => (p as { deviceScaleFactor: number }).deviceScaleFactor);
    expect(ratios.slice(0, 3)).toEqual([1.5, 1.5, 1.5]);
    expect(ratios.at(-1)).toBe(1);
  });

  it('records a screen that changes by itself, or does not open, as not comparable', async () => {
    const { page } = stand([white(), dark()]);
    const entries = await captureScreens(
      page,
      [
        screen({ name: 'Clock' }),
        screen({ name: 'Broken', open: () => Promise.reject(new Error('no such button\nmore')) }),
      ],
      { out: out(), sizes: [small] },
    );
    expect(entries[0]?.notComparable).toContain('it changes by itself');
    expect(entries[1]?.notComparable).toBe('it did not open: no such button');
  });

  it('refuses an empty list of screens', async () => {
    await expect(captureScreens(stand([]).page, [], { out: out() })).rejects.toThrow(
      'there are no screens to capture',
    );
  });
});
