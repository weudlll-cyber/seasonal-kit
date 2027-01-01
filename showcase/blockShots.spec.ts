/**
 * @file   showcase/blockShots.spec.ts
 * @brief  The pictures of every form of the game blocks and of the head and bars, for a person to open: `SK_SHOTS=<folder>` takes them (K359, K364).
 *
 * Responsibility: for every `panel-*`, `ranking-*` and `podium-*` recording the bench draws (`?screen=bench&recording=`) on a
 *                 fitted frame and on a plain page, and for the screens of the head and the bars, `capture` (test tools, K270)
 *                 takes a picture at the owner's two desktop windows (1280 x 630 and 1279 x 663 at a ratio of 1.5) and at a
 *                 phones (412 x 915 at 2.625 and 390 x 844 at 3), in light and in dark, at a root font of 16 and of 32 px (`rootFontPx`, K362), into
 *                 the folder the variable names (`<block>/16px`, `<block>/32px`). Then one montage of each block at each window
 *                 (./blockMontage) is written beside them. `SK_SHOT_BLOCK` names one block where a run is shared between
 *                 jobs. Without `SK_SHOTS` the spec is skipped: it proves nothing, it makes pictures, and a set of them is a
 *                 run of several minutes that belongs to GitHub (`.github/workflows/block-shots.yml`, HOW-TO-CHECK "Pictures
 *                 of the blocks"). The folder is `showcase/screens/` in a checkout, never committed.
 * Depends on:     @playwright/test, ../src/testing/capture, ../src/testing/screens, ./blockMontage, ./captureScreens, ./csp
 * Source:         new in the kit (K359); the set the owner reviewed by eye on 2026-12-30; windows, fonts, head and bars and
 *                 montages are K364.
 */
import { mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { capture, type CaptureScreen } from '../src/testing/capture.js';
import { sizeName, type Size } from '../src/testing/screens.js';
import { montage, type Shot } from './blockMontage.js';
import { screen } from './captureScreens.js';
import { test } from './csp.js';

const out = process.env['SK_SHOTS'];
const only = process.env['SK_SHOT_BLOCK'];
test.skip(out === undefined || out === '', 'SK_SHOTS names the folder the pictures go into');
test.skip(({ browserName }) => browserName !== 'chromium', 'capture is a Chromium tool');

const FRAMES = ['fitted', 'plain'] as const;
const FONTS = [16, 32] as const;
const WINDOWS: readonly Size[] = [
  { width: 1280, height: 630, scale: 1.5 },
  { width: 1279, height: 663, scale: 1.5 },
  { width: 412, height: 915, scale: 2.625 },
  { width: 390, height: 844, scale: 3 },
];

const folder = join(dirname(fileURLToPath(import.meta.url)), 'recordings');
const recordings = (block: string): string[] =>
  readdirSync(folder)
    .filter((f) => f.startsWith(`${block}-`) && f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length))
    .sort();

// The forms of a block: every recording on a fitted frame and on a plain page.
const formsOf = (block: string): CaptureScreen[] =>
  recordings(block).flatMap((name) =>
    FRAMES.map((frame) =>
      screen(`${name}-${frame}`, `/?screen=bench&recording=${name}&frame=${frame}`),
    ),
  );

// The head and the bars: the start page with the header and the game bar, the full header, the roles' headers, the low strip,
// the game bar alone, the shared screen and the dock's foot.
const HEAD_AND_BARS: CaptureScreen[] = [
  screen('head-start', '/'),
  screen('head-full', '/?screen=full-header'),
  screen('head-role-host', '/?screen=role-header&role=host'),
  screen('head-role-player', '/?screen=role-header&role=player'),
  screen('bars-game', '/?screen=bar'),
  screen('bars-strip', '/?screen=strip'),
  screen('bars-shared', '/?screen=shared&standalone=1'),
  screen('bars-dock-foot', '/?screen=dock-foot'),
];

// The pages that are not the game screen (step B, K371): a normal page that scrolls as a whole.
// Each is taken at the top and scrolled to its last line, so the window's foot above the chat strip is seen too.
const PAGES: CaptureScreen[] = ['result', 'lobby', 'start', 'pause', 'board'].flatMap((name) => [
  screen(`page-${name}`, `/?screen=page-${name}`),
  {
    ...screen(`page-${name}-end`, `/?screen=page-${name}`),
    scrollTo: '[data-testid="last-line"]',
  },
]);

const BLOCKS: Readonly<Record<string, () => CaptureScreen[]>> = {
  panel: () => formsOf('panel'),
  ranking: () => formsOf('ranking'),
  podium: () => formsOf('podium'),
  'head-and-bars': () => HEAD_AND_BARS,
  pages: () => PAGES,
};

for (const [block, screensOf] of Object.entries(BLOCKS)) {
  test(`the pictures of every ${block} form`, async ({ page, browser }) => {
    test.skip(
      only !== undefined && only !== '' && only !== block,
      `SK_SHOT_BLOCK is ${only ?? ''}`,
    );
    const screens = screensOf();
    // A picture is taken twice and waits for rest: a generous time for each screen, window, scheme and font.
    test.setTimeout(120_000 + screens.length * WINDOWS.length * FONTS.length * 2 * 20_000);
    const root = join(out ?? '', block);
    const shots: Shot[] = [];
    for (const rootFontPx of FONTS) {
      const taken = await capture(page, screens, {
        out: join(root, `${String(rootFontPx)}px`),
        sizes: WINDOWS,
        rootFontPx,
      });
      shots.push(...taken.map((entry) => ({ entry, rootFontPx })));
    }
    mkdirSync(root, { recursive: true });
    for (const size of WINDOWS) {
      await montage(
        browser,
        root,
        shots.filter((s) => s.entry.size === sizeName(size)),
        `montage-${block}-${sizeName(size)}`,
      );
    }
  });
}
