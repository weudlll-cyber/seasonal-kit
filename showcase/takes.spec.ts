/**
 * @file   showcase/takes.spec.ts
 * @brief  The showcase's picture set as a take: the kit's own use of `capture` (test tools, step 2).
 *
 * Responsibility: runs only in the `capture` project (playwright.config.ts: Chromium with the raster flags
 *                 `RASTER_ARGS`) and only where `SK_TAKE_OUT` names a folder. It takes `SHOWCASE_SCREENS` at
 *                 `SHOWCASE_SIZES` in both schemes into that folder. `SK_TAKE_CHANGED` names a file with one
 *                 changed source path per line (`git diff --name-only <base>` writes it): then only the screens
 *                 `SCREEN_MAP` names for those files are taken, all of them where a file is in no entry, and
 *                 the unmapped files are printed. `SK_TAKE_SETTLE_MS` shortens the wait between a picture's two
 *                 takes for a quick look. Compare two folders with `sk-compare takes`.
 * Depends on:     @playwright/test, node:fs, ../src/testing/capture, captureMap, captureTake, ./captureScreens
 * Source:         new in the kit (test tools, step 2).
 */
import { readFileSync } from 'node:fs';

import { capture } from '../src/testing/capture.js';
import { screensFor } from '../src/testing/captureMap.js';
import { writeTake } from '../src/testing/captureTake.js';

import { SCREEN_MAP, SHOWCASE_SCREENS, SHOWCASE_SIZES } from './captureScreens.js';
import { expect, test } from './csp.js';

const out = process.env['SK_TAKE_OUT'];
const changedFile = process.env['SK_TAKE_CHANGED'];
const settleMs = Number(process.env['SK_TAKE_SETTLE_MS'] ?? '1100');

test.skip(out === undefined, 'SK_TAKE_OUT names the folder of the take');

test('take the showcase screens', async ({ page }) => {
  test.skip(test.info().project.name !== 'capture', 'the take runs in the capture project');
  test.setTimeout(30 * 60_000);
  const folder = out ?? '';
  const names = SHOWCASE_SCREENS.map((s) => s.name);
  const changed =
    changedFile === undefined
      ? undefined
      : readFileSync(changedFile, 'utf8')
          .split(/\r?\n/)
          .filter((line) => line.trim() !== '');
  const choice =
    changed === undefined
      ? { screens: names, unmapped: [] }
      : screensFor(SCREEN_MAP, changed, names);
  process.stdout.write(`TAKE screens: ${choice.screens.join(', ') || 'none'}\n`);
  if (choice.unmapped.length > 0) {
    process.stdout.write(`TAKE unmapped, so every screen: ${choice.unmapped.join(', ')}\n`);
  }
  if (choice.screens.length === 0) {
    writeTake(folder, []);
    return;
  }
  const entries = await capture(page, SHOWCASE_SCREENS, {
    out: folder,
    sizes: SHOWCASE_SIZES,
    only: choice.screens,
    settleMs,
  });
  expect(entries.length).toBeGreaterThan(0);
  const loose = entries.filter((e) => e.notComparable !== undefined);
  process.stdout.write(
    `TAKE pictures: ${String(entries.length)}, not comparable: ${String(loose.length)}\n`,
  );
});
