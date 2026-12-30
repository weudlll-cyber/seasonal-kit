/**
 * @file   showcase/blockSix.spec.ts
 * @brief  Each form of the game blocks (Panel and Ranking so far), drawn from its recording at the six scales, in a fitted frame and on a plain page (K322 to K324).
 *
 * Responsibility: for every `panel-*` and `ranking-*` recording (`podium-*` joins with its block) (`showcase/recordings`) the bench draws the form
 *                 (`?screen=bench&recording=<name>&frame=<fitted|plain>&font=<px>`, ./bench/BlockFrame) at the device
 *                 scales 1, 1.25, 1.5, 2, 2.5 and 2.625 at 1280 x 630, and at 1 and 2.625 at 390 x 844 (a phone), with a root font of 16 and of
 *                 32 px, and the probe (`src/testing/probe`) finds nothing: no sideways scroll, nothing outside, no
 *                 clipped text, no target under its size, no block under its minimum space. In the fitted frame the
 *                 fit has settled (`data-sk-fit-scale`); on the plain page there is no fit at all (no
 *                 `data-sk-fit-scale`, no `--fit`), and the page itself holds the block whole: a block that needed the fit, a measured
 *                 height or a scroll box to render right fails here. The block's root is shown in both.
 * Depends on:     @playwright/test, ../src/testing/probe, ./csp, ./screens, ./ownHeldShared (the six scales)
 * Source:         new in the kit (K322).
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { SCALES } from './ownHeldShared.js';
import { settled } from './screens.js';

// The blocks built so far; each joins with its recordings.
const BLOCKS = ['panel', 'ranking'] as const;
const FRAMES = ['fitted', 'plain'] as const;
const FONTS = [16, 32] as const;
const WINDOWS = [
  { name: '1280x630', width: 1280, height: 630, scales: SCALES },
  { name: '390x844', width: 390, height: 844, scales: [1, 2.625] },
] as const;

const folder = join(dirname(fileURLToPath(import.meta.url)), 'recordings');
const recordingsOf = (block: string): string[] =>
  readdirSync(folder)
    .filter((f) => f.startsWith(`${block}-`) && f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length));

// What the probe found, as one list of lines (an empty one is a pass).
async function findings(page: Page): Promise<string[]> {
  const seen = await probe(page);
  const out: string[] = [];
  for (const [name, value] of Object.entries(seen)) {
    if (value === true) out.push(name);
    else if (Array.isArray(value)) out.push(...value.map((v) => `${name}: ${String(v)}`));
  }
  return out;
}

for (const block of BLOCKS) {
  for (const win of WINDOWS) {
    for (const scale of win.scales) {
      test.describe(`${block} at ${win.name}, device scale ${String(scale)}`, () => {
        test.use({ viewport: { width: win.width, height: win.height }, deviceScaleFactor: scale });
        for (const frame of FRAMES) {
          for (const font of FONTS) {
            test(`every form on a ${frame} frame at a root font of ${String(font)} px has no finding`, async ({
              page,
            }) => {
              const names = recordingsOf(block);
              // Each recording is one page load and one probe: the test's time grows with their number.
              test.setTimeout(10_000 + names.length * 12_000);
              expect(names.length, `no ${block}-* recording`).toBeGreaterThan(0);
              for (const name of names) {
                await page.goto(
                  `/?screen=bench&recording=${name}&frame=${frame}&font=${String(font)}`,
                );
                // A form with nothing to show (an empty ranking) is the kit's load state, not the block.
                const shown = page.locator(
                  `[data-sk-block="${block}"], [data-sk-block="load-state"]`,
                );
                await expect(shown.first()).toBeVisible();
                await settled(page);
                expect(await findings(page), name).toEqual([]);
                const fits = await page.locator('[data-sk-fit-scale]').count();
                if (frame === 'plain') expect(fits, `${name}: a fit on a plain page`).toBe(0);
                else expect(fits, `${name}: no fit in the fitted frame`).toBeGreaterThan(0);
              }
            });
          }
        }
      });
    }
  }
}
