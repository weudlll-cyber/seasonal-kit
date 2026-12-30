/**
 * @file   showcase/bench.spec.ts
 * @brief  The screen bench draws a screen from a checked-in recording exactly as the live screen is drawn (K308).
 *
 * Responsibility: for the two recordings (`showcase/recordings/held-list.json`, the docked list with a held own row, and
 *                 `dock-column.json`, the docked column with a list reaching below it) the spec takes the live screen
 *                 and the screen drawn from the recording with `capture` (test tools, K270) at the six scales of the
 *                 own-row specs, in both colour schemes, and reads that every picture of the one is the same bytes
 *                 as the picture of the other. At a root font of 20 px (`&font=`) one picture of each is compared with the
 *                 live screen's at the same root font. And a recording that cannot be drawn says why, on the page.
 * Depends on:     @playwright/test, ../src/testing/capture, ./captureScreens, ./ownHeldShared
 * Source:         new in the kit (K308).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Page } from '@playwright/test';

import { capture } from '../src/testing/capture.js';
import type { Size, Theme } from '../src/testing/screens.js';
import { ROOT_FONT_EVENT } from '../src/index.js';

import { screen } from './captureScreens.js';
import { expect, test } from './csp.js';
import { SCALES } from './ownHeldShared.js';
import { settled } from './screens.js';

// capture drives Chromium (pixel ratio by CDP), so the bench's proof runs there only, as the capture specs do.
test.skip(({ browserName }) => browserName !== 'chromium', 'capture is a Chromium tool');

const SIZES = SCALES.map((scale) => ({ width: 1280, height: 630, scale }));
const RECORDINGS = [
  { name: 'held-list', live: '/?screen=dock-foot&held=1' },
  { name: 'dock-column', live: '/?screen=dock-foot' },
];

// Light at the six scales, and dark once, at the owner's display scale: a picture takes seconds, so dark is not taken six times.
const PLANS = [
  ['at six scales in light', SIZES, 'light'],
  ['at 1.5 in dark', [SIZES[2] ?? { width: 1280, height: 630, scale: 1.5 }], 'dark'],
] as const;

// The live screen and the screen drawn from its recording, taken by `capture` into two folders: the same files, the same bytes.
async function expectSamePictures(
  page: Page,
  {
    name,
    live,
    sizes,
    scheme,
    folder,
  }: { name: string; live: string; sizes: readonly Size[]; scheme: Theme; folder: string },
): Promise<void> {
  const dirs = { live: join(folder, 'live'), bench: join(folder, 'bench') };
  const options = { sizes, schemes: [scheme], settleMs: 50 };
  const seen = await capture(page, [screen(name, live)], { ...options, out: dirs.live });
  const drawn = await capture(page, [screen(name, `/?screen=bench&recording=${name}`)], {
    ...options,
    out: dirs.bench,
  });
  expect(seen).toHaveLength(sizes.length);
  // One file for each size: two ratios of one window must not write the same name.
  expect(new Set(seen.map((e) => e.file)).size).toBe(sizes.length);
  expect(drawn.map((e) => e.file)).toEqual(seen.map((e) => e.file));
  for (const e of [...seen, ...drawn]) expect(e.notComparable, e.file).toBeUndefined();
  for (const { file } of seen) {
    const same = readFileSync(join(dirs.live, file)).equals(readFileSync(join(dirs.bench, file)));
    expect(same, `${file}: the recording's picture differs from the live screen's`).toBe(true);
  }
}

test.describe('a screen drawn from its recording', () => {
  for (const { name, live } of RECORDINGS) {
    for (const [what, sizes, scheme] of PLANS) {
      test(`${name} is the live screen ${what}`, async ({ page }, info) => {
        test.setTimeout(5 * 60_000);
        await expectSamePictures(page, {
          name,
          live,
          sizes,
          scheme,
          folder: info.outputPath('take'),
        });
      });
    }

    test(`${name} at a root font of 20 px is the live screen at that font`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 630 });
      await page.goto(live);
      await page.evaluate((event) => {
        document.documentElement.style.fontSize = '20px';
        document.dispatchEvent(new CustomEvent(event, { detail: { fontSize: 20 } }));
      }, ROOT_FONT_EVENT);
      await settled(page);
      const seen = await page.screenshot({ caret: 'hide' });
      await page.goto(`/?screen=bench&recording=${name}&font=20`);
      await settled(page);
      const drawn = await page.screenshot({ caret: 'hide' });
      expect(drawn.equals(seen), 'the picture at 20 px differs from the live screen at 20 px').toBe(
        true,
      );
    });
  }

  test('a recording that is missing or not drawable says why on the page', async ({ page }) => {
    await page.goto('/?screen=bench&recording=nothing-by-this-name');
    await expect(page.locator('[data-sk-bench-error]')).toHaveText(
      'no recording named "nothing-by-this-name"',
    );
  });
});
