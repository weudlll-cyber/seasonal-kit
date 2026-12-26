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
 *                 Since v0.52.1 time stands still: before a screen opens the page's clock is fixed
 *                 (`page.clock.setFixedTime`) at `COMPARE_INSTANT`, so `Date.now()` and `new Date()`
 *                 are the same instant in both runs and a clock built on them shows the same text
 *                 (a timer that counts its own ticks still runs: mark it). An element with
 *                 `data-sk-volatile` is masked in every picture (the same flat colour in both runs):
 *                 a counter such as "running for 2 min". A second call into the same `out` adds to
 *                 `captures.json` (a repository with several games calls once for each); a screen
 *                 name given twice, in one call or across calls into one folder, is refused.
 *                 Since v0.60.6 a screen may carry `advanceClockMs`: after it opened the fixed clock is
 *                 set that many ms later (`instantAfter`), the same in both runs, so a screen that
 *                 advances on time (a ceremony) reaches its end.
 *                 Since v0.53.0 a screen's data is on it before the first picture: the page's requests
 *                 are counted from before it opens and the picture waits until none is in flight and none
 *                 has started for half a second (`idleMs`, at most 5 s; ./compareIdle).
 * Depends on:     ./compareImages, ./compareFolder, ./compareEntries, ./compareIdle, ./screens, ./serverBuild,
 *                 ./sweep (types), ./sweepMotion,
 *                 ./sweepShare; node:fs; @playwright/test (types)
 * Source:         new in the kit (K140); reuses the sweep's screen list, its setups and its size and
 *                 root-font handling.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

import type { CDPSession, Page } from '@playwright/test';

import { earlierEntries } from './compareEntries.js';
import { compareImages } from './compareImages.js';
import { watchNetwork } from './compareIdle.js';
import { within } from './compareFolder.js';
import { applyTheme, type Size } from './screens.js';
import type { SweepScreen } from './sweep.js';
import { motionEnded } from './sweepMotion.js';
import { setupGroups, unitsOf } from './sweepShare.js';
import { checkServerBuild, headCommit } from './serverBuild.js';

// The wait between a screen's two pictures when `settleMs` is not given, in ms.
const SETTLE_MS = 1100;

// The instant the page's clock stands at in every picture (since v0.52.1), the same in both runs.
export const COMPARE_INSTANT = '2026-01-15T12:00:00.000Z';

// The instant the page's clock is moved to after a screen opened, `advanceMs` later than
// `COMPARE_INSTANT` (since v0.60.6): the same in both runs, so a screen that advances on time
// reaches its end in both.
export const instantAfter = (advanceMs: number): Date =>
  new Date(Date.parse(COMPARE_INSTANT) + advanceMs);

// The colour an element marked `data-sk-volatile` is painted over with (since v0.52.1).
const MASK_COLOUR = '#ff00ff';

// The sizes of a comparison (K140): a desktop and a phone, at the normal font, and since v0.60.2 the
// owner's two windows (rule of 2026-12-09): 1920 x 1080 and 1920 x 1200 screens at a display scale of
// 150 %, which are 1280 x 630 and 1279 x 663 CSS px at a device pixel ratio of 1.5.
export const COMPARE_SIZES: readonly Size[] = [
  { width: 1920, height: 950 },
  { width: 390, height: 844 },
  { width: 1280, height: 630, scale: 1.5 },
  { width: 1279, height: 663, scale: 1.5 },
];

// The CDP session that holds a page's pixel ratio: an emulation ends with the session that set it.
const sessions = new WeakMap<Page, Promise<CDPSession>>();

// The window's size, at its pixel ratio. Playwright's own `setViewportSize` puts the context's ratio
// back, so a ratio of 1.5 is set after it, by the protocol (Chromium); a size at 1 needs nothing.
async function resize(page: Page, size: Size, height = size.height): Promise<void> {
  await page.setViewportSize({ width: size.width, height });
  const scale = size.scale ?? 1;
  const held = sessions.get(page);
  // A size at 1 needs nothing until the page has had a ratio set; then the ratio is set back to 1.
  if (scale === 1 && held === undefined) return;
  const session = held ?? page.context().newCDPSession(page);
  sessions.set(page, session);
  await (
    await session
  ).send('Emulation.setDeviceMetricsOverride', {
    width: size.width,
    height,
    deviceScaleFactor: scale,
    mobile: false,
  });
}

// The one screenshot of the testing entry's tools (the compare pictures and, since v0.61.0, the played
// match's): the caret hidden, everything else as the caller says.
export const pictureOf = (
  page: Page,
  options: Parameters<Page['screenshot']>[0] = {},
): Promise<Buffer> => page.screenshot({ caret: 'hide', ...options });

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
  // The wait between a screen's two pictures, in ms. Default `SETTLE_MS`.
  readonly settleMs?: number;
  // The longest wait for the screen's data (requests in flight) before its pictures, in ms.
  // Default 5000; a page that never goes quiet is pictured at the end of it (since v0.53.0).
  readonly idleMs?: number;
}

const sizeName = (size: Size): string => `${String(size.width)}x${String(size.height)}`;
const fileOf = (screen: string, size: Size): string =>
  `${screen
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}__${sizeName(size)}.png`;

async function look(
  page: Page,
  screen: SweepScreen,
  size: Size,
  idleMs: number | undefined,
): Promise<void> {
  await page.clock.setFixedTime(new Date(COMPARE_INSTANT));
  await resize(page, size);
  // The requests of the screen are counted from before it opens.
  const network = watchNetwork(page);
  try {
    await screen.open(page);
    // A screen that advances on time (`advanceClockMs`): the fixed clock moves on, once, before the pictures.
    if (screen.advanceClockMs !== undefined) {
      await page.clock.setFixedTime(instantAfter(screen.advanceClockMs));
    }
    await settle(page, screen, size, () => network.quiet(idleMs));
  } finally {
    network.stop();
  }
}

async function settle(
  page: Page,
  screen: SweepScreen,
  size: Size,
  dataArrived: () => Promise<void>,
): Promise<void> {
  // As the sweep does: the page's own size logic hears that the root font is 16 px.
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '16px';
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 16 } }));
  });
  await applyTheme(page, 'light');
  // A pixel off the height and back: parts that measure on a resize measure again.
  await resize(page, size, size.height - 1);
  await resize(page, size);
  // What the screen fetches after it opened is on it before the first picture (since v0.53.0).
  await dataArrived();
  await motionEnded(page, screen.intendedMotion ?? []);
}

// Under sk-compare: whose server is this? Asked once, with the first screen open and before its
// picture; the old state of a first adoption may have no badge yet (K178).
function badgeCheck(): (page: Page) => Promise<void> {
  const game = process.env['SK_COMPARE_GAME'];
  let asked = game === undefined || game === '';
  return async (page) => {
    if (asked) return;
    asked = true;
    const mayLack = process.env['SK_COMPARE_SIDE'] === 'old';
    await checkServerBuild(page, { game: game ?? '', commit: headCommit(), mayLack });
  };
}

// What every picture of a call shares: its options and the one question to the server.
interface Call {
  readonly options: CaptureOptions;
  readonly served: (page: Page) => Promise<void>;
}

async function takeOne(
  page: Page,
  screen: SweepScreen,
  size: Size,
  { options, served }: Call,
): Promise<CaptureEntry> {
  const file = fileOf(screen.name, size);
  const entry = { screen: screen.name, size: sizeName(size), file };
  try {
    await look(page, screen, size, options.idleMs);
  } catch (error) {
    const why = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
    return { ...entry, notComparable: `it did not open: ${why}` };
  }
  await served(page);
  // What is marked volatile is painted over, the same in both runs (since v0.52.1).
  const shot = (): Promise<Buffer> =>
    pictureOf(page, {
      animations: 'disabled',
      mask: [page.locator('[data-sk-volatile]')],
      maskColor: MASK_COLOUR,
    });
  const first = await shot();
  await page.waitForTimeout(options.settleMs ?? SETTLE_MS);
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
  const earlier = earlierEntries(options.out, screens);
  const entries: CaptureEntry[] = [];
  const call = { options, served: badgeCheck() };
  for (const unit of unitsOf(screens)) {
    const first = unit[0];
    const setup = first?.shared ?? { run: first?.setup, perSize: first?.setupPerSize === true };
    for (const group of setupGroups(
      setup.perSize,
      sizes.map((size) => ({ size })),
    )) {
      await setup.run?.(page);
      for (const screen of unit) {
        for (const { size } of group) {
          entries.push(await takeOne(page, screen, size, call));
        }
      }
    }
  }
  writeFileSync(
    within(options.out, 'captures.json'),
    JSON.stringify([...earlier, ...entries], null, 2),
  );
  return entries;
}
