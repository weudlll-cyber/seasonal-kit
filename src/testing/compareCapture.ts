/**
 * @file   src/testing/compareCapture.ts
 * @brief  A game's screens as images, for the compare tool: one picture of each screen at each size
 *         (K140). The game's own browser test calls it, once on the old kit and once on the new.
 *
 * Responsibility: `captureScreens(page, screens, { out })` takes the screens the game's sweep
 *                 already declares (`SweepScreen`: its `open`, `setup`, `setupPerSize` and shared
 *                 setups, with the stand-in's states they build) at 1920x950 and 390x844, at a 16 px
 *                 root font, in light, and writes `<out>/<screen>__<size>.png` and
 *                 `<out>/captures.json`. It walks them as the sweep does (`unitsOf`, `setupGroups`),
 *                 sets the window, opens the screen, sets the root font and says so to the page
 *                 (`sk-root-font`), sets the theme and waits for what moves to come to rest
 *                 (`motionEnded`). Each screen is taken twice, `settleMs` apart (1100 ms, so a clock
 *                 that shows seconds ticks); where the two differ the screen changes by itself (a
 *                 clock, a timer, a random value the stand-in does not pin) and is recorded as not
 *                 comparable, with that reason, never as changed. A screen that does not open is
 *                 not comparable either. Writes only under `out`.
 * Depends on:     ./compareImages, ./compareFolder, ./screens, ./sweep (types), ./sweepMotion,
 *                 ./sweepShare; node:fs; @playwright/test (types)
 * Source:         new in the kit (K140); reuses the sweep's screen list, its setups and its size and
 *                 root-font handling.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import { compareImages } from './compareImages.js';
import { within } from './compareFolder.js';
import { applyTheme, type Size } from './screens.js';
import type { SweepScreen } from './sweep.js';
import { motionEnded } from './sweepMotion.js';
import { setupGroups, unitsOf } from './sweepShare.js';

// The two sizes of a comparison (K140): a desktop and a phone, at the normal font.
export const COMPARE_SIZES: readonly Size[] = [
  { width: 1920, height: 950 },
  { width: 390, height: 844 },
];

export interface CaptureEntry {
  readonly screen: string;
  readonly size: string;
  readonly file: string;
  // Why the screen cannot be compared, where it cannot.
  readonly notComparable?: string;
}

export interface CaptureOptions {
  readonly out: string;
  readonly sizes?: readonly Size[];
  // The wait between a screen's two pictures, in ms. Default 1100.
  readonly settleMs?: number;
}

const sizeName = (size: Size): string => `${String(size.width)}x${String(size.height)}`;
const fileOf = (screen: string, size: Size): string =>
  `${screen
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}__${sizeName(size)}.png`;

async function look(page: Page, screen: SweepScreen, size: Size): Promise<void> {
  await page.setViewportSize(size);
  await screen.open(page);
  // As the sweep does: the page's own size logic hears that the root font is 16 px.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '16px';
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 16 } }));
  });
  await applyTheme(page, 'light');
  // A pixel off the height and back: parts that measure on a resize measure again.
  await page.setViewportSize({ ...size, height: size.height - 1 });
  await page.setViewportSize(size);
  await motionEnded(page, screen.intendedMotion ?? []);
}

async function takeOne(
  page: Page,
  screen: SweepScreen,
  size: Size,
  options: CaptureOptions,
): Promise<CaptureEntry> {
  const file = fileOf(screen.name, size);
  const entry = { screen: screen.name, size: sizeName(size), file };
  try {
    await look(page, screen, size);
  } catch (error) {
    const why = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
    return { ...entry, notComparable: `it did not open: ${why}` };
  }
  const shot = (): Promise<Buffer> => page.screenshot({ animations: 'disabled', caret: 'hide' });
  const first = await shot();
  await page.waitForTimeout(options.settleMs ?? 1100);
  if (compareImages(first, await shot()).changed) {
    const why =
      'it changes by itself between two pictures a moment apart (a clock, a timer or a random value the stand-in does not pin)';
    return { ...entry, notComparable: why };
  }
  writeFileSync(within(options.out, file), first);
  return entry;
}

export async function captureScreens(
  page: Page,
  screens: readonly SweepScreen[],
  options: CaptureOptions,
): Promise<CaptureEntry[]> {
  const sizes = options.sizes ?? COMPARE_SIZES;
  if (screens.length === 0) throw new Error('there are no screens to capture');
  mkdirSync(options.out, { recursive: true });
  const entries: CaptureEntry[] = [];
  for (const unit of unitsOf(screens)) {
    const first = unit[0];
    const setup = first?.shared ?? { run: first?.setup, perSize: first?.setupPerSize === true };
    for (const group of setupGroups(
      setup.perSize,
      sizes.map((size) => ({ size })),
    )) {
      await setup.run?.(page);
      for (const screen of unit) {
        for (const { size } of group) entries.push(await takeOne(page, screen, size, options));
      }
    }
  }
  writeFileSync(within(options.out, 'captures.json'), JSON.stringify(entries, null, 2));
  return entries;
}
