/**
 * @file   showcase/blockShots.spec.ts
 * @brief  The pictures of every form of the game blocks, for a person to open: `SK_SHOTS=<folder>` takes them (K359).
 *
 * Responsibility: for every `panel-*`, `ranking-*` and `podium-*` recording the bench draws (`?screen=bench&recording=`)
 *                 on a fitted frame and on a plain page, `capture` (test tools, K270) takes a picture at the owner's desktop
 *                 window (1280 x 630 at a ratio of 1.5) and at a phone (390 x 844), in light and in dark, into the folder
 *                 the variable names. Without the variable the spec is skipped: it proves nothing, it makes pictures, and a
 *                 set of them is a run of several minutes that belongs to GitHub (`.github/workflows/block-shots.yml`, HOW-TO-CHECK
 *                 "Pictures of the blocks"). The folder is `showcase/screens/` in a checkout, never committed.
 * Depends on:     @playwright/test, ../src/testing/capture, ./captureScreens, ./csp
 * Source:         new in the kit (K359); the set the owner reviewed by eye on 2026-12-30.
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { capture } from '../src/testing/capture.js';
import { screen } from './captureScreens.js';
import { test } from './csp.js';

const out = process.env['SK_SHOTS'];
test.skip(out === undefined || out === '', 'SK_SHOTS names the folder the pictures go into');
test.skip(({ browserName }) => browserName !== 'chromium', 'capture is a Chromium tool');

const BLOCKS = ['panel', 'ranking', 'podium'] as const;
const FRAMES = ['fitted', 'plain'] as const;
const SIZES = [
  { width: 1280, height: 630, scale: 1.5 },
  { width: 390, height: 844 },
] as const;

const folder = join(dirname(fileURLToPath(import.meta.url)), 'recordings');
const recordings = (block: string): string[] =>
  readdirSync(folder)
    .filter((f) => f.startsWith(`${block}-`) && f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length))
    .sort();

for (const block of BLOCKS) {
  test(`the pictures of every ${block} form`, async ({ page }) => {
    const names = recordings(block);
    // A picture is taken twice and waits for rest: a generous time for each recording and frame.
    test.setTimeout(60_000 + names.length * FRAMES.length * 90_000);
    const screens = names.flatMap((name) =>
      FRAMES.map((frame) =>
        screen(`${name}-${frame}`, `/?screen=bench&recording=${name}&frame=${frame}`),
      ),
    );
    await capture(page, screens, { out: join(out ?? '', block), sizes: SIZES });
  });
}
