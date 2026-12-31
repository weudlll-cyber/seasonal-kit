/**
 * @file   src/testing/capture.ts
 * @brief  The tool `capture`: the pictures of a set of screens at a set of sizes, in both colour schemes,
 *         alone and embedded, the same every time (test tools, step 2).
 *
 * Responsibility: `capture(page, screens, { out })` takes each screen of the list (its `open`, `setup`,
 *                 `setupPerSize` and shared setups, walked as the sweep walks them: `unitsOf`,
 *                 `setupGroups`) at each size of `sizes` (default `TAKE_SIZES`) in each scheme of `schemes`
 *                 (default light and dark), and a screen that has `openEmbedded` also embedded. It writes a
 *                 take (./captureTake): `<out>/take.json` and the PNGs.
 *                 Deterministic by default (./captureDeterminism): the clock stands at `TAKE_INSTANT` (a
 *                 screen with `advanceClockMs` moves it once after it opened), `Math.random` is seeded
 *                 (`seed`), `fixtures(page)` answers outside data before the screen opens, the colour scheme
 *                 is given to the browser (`emulateMedia`) and set on the page as a person does (`applyTheme`),
 *                 the root font is 16 px and says so to the page (`sk-root-font`), an element marked
 *                 `data-sk-volatile` is painted over, the page's requests have ended and what moves has come to
 *                 rest before a picture, the page's layout is built again from nothing (scroll and focus kept, so a
 *                 first paint that differs from a full layout cannot differ between takes), and each picture is taken
 *                 when the page is still (./captureStill: the same read of it for `STILL_FRAMES` frames, at most `stillMs`),
 *                 and twice: a screen that does not come to rest, or looks otherwise the second time, is recorded as not
 *                 comparable, with that reason, never as changed. A screen that
 *                 does not open is not comparable either. The browser's own raster flags are `RASTER_ARGS`
 *                 (a launch option of the Playwright project, not a page's). A screen's `scrollTo` puts one
 *                 element at the top of the window before the picture. `only` takes just the named
 *                 screens: the ones ./captureMap `screensFor` names for the files a branch changed.
 *                 A second call into one folder adds to it; a screen name given twice is refused.
 *                 Under `sk-compare` the first picture also checks whose server this is (./serverBuild).
 * Depends on:     ./captureDeterminism, ./captureStill, ./captureTake, ./compareFolder, ./compareIdle, ./compareImages,
 *                 ./screens, ./serverBuild, ./sweep (types), ./sweepMotion, ./sweepShare; node:fs;
 *                 @playwright/test (types)
 * Source:         the take loop, the window's pixel ratio and the waits of the former `compareCapture.ts`
 *                 (K140, v0.51.0 to v0.60.6); the schemes, the embedded mode, the seed, the fixtures and `only`
 *                 are new (test tools, step 2).
 */
import { mkdirSync, writeFileSync } from 'node:fs';

import type { CDPSession, Page } from '@playwright/test';

import { ROOT_FONT_EVENT } from '../refit.js';
import {
  instantAfter,
  prepare,
  rebuildLayout,
  TAKE_SEED,
  type Fixtures,
} from './captureDeterminism.js';
import { waitStill } from './captureStill.js';
import { earlierEntries, fileOf, writeTake, type Mode, type TakeEntry } from './captureTake.js';
import { within } from './compareFolder.js';
import { watchNetwork } from './compareIdle.js';
import { compareImages } from './compareImages.js';
import { applyTheme, sizeName, type Size, type Theme } from './screens.js';
import { checkServerBuild, headCommit } from './serverBuild.js';
import type { SweepScreen } from './sweep.js';
import { motionEnded } from './sweepMotion.js';
import { setupGroups, unitsOf } from './sweepShare.js';

// A screen of the sweep's kind that may also be shown embedded (in the website's frame, a dock): the
// way to open it so. Its pictures are the same screen's, named `…__embedded.png`.
export interface CaptureScreen extends SweepScreen {
  readonly openEmbedded?: (page: Page) => Promise<void>;
  // A selector scrolled to the top of the window once the screen has settled. A page that moves itself (a panel
  // that takes focus on mount scrolls to it, and where it stops depends on how far the layout had come) is
  // pictured at one place, not wherever that race ended.
  readonly scrollTo?: string;
}

// The default sizes: a desktop and a phone at the normal font, and the owner's two windows, 1920x1080 and
// 1920x1200 screens at a display scale of 150 %, which are 1280x630 and 1279x663 CSS px at a ratio of 1.5.
export const TAKE_SIZES: readonly Size[] = [
  { width: 1920, height: 950 },
  { width: 390, height: 844 },
  { width: 1280, height: 630, scale: 1.5 },
  { width: 1279, height: 663, scale: 1.5 },
];

const SCHEMES: readonly Theme[] = ['light', 'dark'];

export interface CaptureOptions {
  readonly out: string;
  readonly sizes?: readonly Size[];
  // Default: both schemes.
  readonly schemes?: readonly Theme[];
  // Default `TAKE_SEED`.
  readonly seed?: number;
  // Outside data, answered before each screen opens.
  readonly fixtures?: Fixtures;
  // Only these screens (by name), where given; a name the list lacks is an error.
  readonly only?: readonly string[];
  // The longest wait for a page to come to rest (see captureStill), in ms. Default 1100.
  readonly stillMs?: number;
  // The longest wait for a screen's data (requests in flight), in ms. Default 5000.
  readonly idleMs?: number;
}

const STILL_MS = 1100;
// The colour an element marked `data-sk-volatile` is painted over with, the same in every take.
const MASK_COLOUR = '#ff00ff';

// The CDP session that holds a page's pixel ratio: an emulation ends with the session that set it.
const sessions = new WeakMap<Page, Promise<CDPSession>>();

// The window's size at its pixel ratio. Playwright's `setViewportSize` puts the context's ratio back, so a
// ratio of 1.5 is set after it, by the protocol (Chromium); a size at 1 needs nothing.
async function resize(page: Page, size: Size, height = size.height): Promise<void> {
  await page.setViewportSize({ width: size.width, height });
  const scale = size.scale ?? 1;
  const held = sessions.get(page);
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

// The one screenshot of the testing entry's tools: the caret hidden, the rest as the caller says.
export const pictureOf = (
  page: Page,
  options: Parameters<Page['screenshot']>[0] = {},
): Promise<Buffer> => page.screenshot({ caret: 'hide', ...options });

// What every picture of a call shares.
interface Call {
  readonly options: CaptureOptions;
  readonly served: (page: Page) => Promise<void>;
}

// What one picture is: a screen, a size, a scheme and a way of showing it.
interface Shot {
  readonly screen: CaptureScreen;
  readonly size: Size;
  readonly scheme: Theme;
  readonly mode: Mode;
}

async function settle(page: Page, shot: Shot, quiet: () => Promise<void>): Promise<void> {
  const { screen, size, scheme } = shot;
  // As the sweep does: the page's own size logic hears that the root font is 16 px.
  await page.evaluate((event) => {
    document.documentElement.style.fontSize = '16px';
    document.dispatchEvent(new CustomEvent(event, { detail: { fontSize: 16 } }));
  }, ROOT_FONT_EVENT);
  await applyTheme(page, scheme);
  // A pixel off the height and back: parts that measure on a resize measure again.
  await resize(page, size, size.height - 1);
  await resize(page, size);
  await quiet();
  if (screen.scrollTo !== undefined) {
    await page
      .locator(screen.scrollTo)
      .first()
      .evaluate((el) => {
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
  }
  await rebuildLayout(page);
  await motionEnded(page, screen.intendedMotion ?? []);
}

async function look(page: Page, shot: Shot, { options }: Call): Promise<void> {
  const { screen, size, scheme, mode } = shot;
  await prepare(page, { seed: options.seed ?? TAKE_SEED, fixtures: options.fixtures, scheme });
  await resize(page, size);
  // The requests of the screen are counted from before it opens.
  const network = watchNetwork(page);
  try {
    await (mode === 'embedded' ? screen.openEmbedded?.(page) : screen.open(page));
    if (screen.advanceClockMs !== undefined) {
      await page.clock.setFixedTime(instantAfter(screen.advanceClockMs));
    }
    await settle(page, shot, () => network.quiet(options.idleMs));
  } finally {
    network.stop();
  }
}

// Under sk-compare: whose server is this? Asked once, with the first screen open and before its picture; the
// old state of a first adoption may have no badge yet (K178).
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

async function takeOne(page: Page, shot: Shot, call: Call): Promise<TakeEntry> {
  const { screen, size, scheme, mode } = shot;
  const file = fileOf(screen.name, size, scheme, mode);
  const entry = { screen: screen.name, size: sizeName(size), scheme, mode, file };
  try {
    await look(page, shot, call);
  } catch (error) {
    const why = (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';
    return { ...entry, notComparable: `it did not open: ${why}` };
  }
  await call.served(page);
  // What is marked volatile is painted over, the same in every take.
  const picture = (): Promise<Buffer> =>
    pictureOf(page, {
      animations: 'disabled',
      mask: [page.locator('[data-sk-volatile]')],
      maskColor: MASK_COLOUR,
    });
  // The picture is taken when the page is still, and again when it is still once more: a page that does not come to
  // rest, or looks otherwise the second time, changes by itself.
  const limit = call.options.stillMs ?? STILL_MS;
  const first = (await waitStill(page, limit)) ? await picture() : undefined;
  if (
    first === undefined ||
    !(await waitStill(page, limit)) ||
    compareImages(first, await picture()).changed
  ) {
    const why =
      'it changes by itself and does not come to rest (a clock, a timer or a random value the stand-in does not pin)';
    return { ...entry, notComparable: why };
  }
  writeFileSync(within(call.options.out, file), first);
  return entry;
}

// The screens of the call: all, or the named ones (a name the list lacks is an error).
function chosen(
  screens: readonly CaptureScreen[],
  only: readonly string[] | undefined,
): readonly CaptureScreen[] {
  if (only === undefined) return screens;
  const missing = only.filter((name) => !screens.some((s) => s.name === name));
  if (missing.length > 0) throw new Error(`no such screen to take: ${missing.join(', ')}`);
  return screens.filter((s) => only.includes(s.name));
}

// The pictures of one screen at the sizes of a setup group: each size in each scheme, alone, and embedded
// where the screen has a way to open it so.
function shotsOf(screen: CaptureScreen, sizes: readonly Size[], schemes: readonly Theme[]): Shot[] {
  const modes: readonly Mode[] =
    screen.openEmbedded === undefined ? ['alone'] : ['alone', 'embedded'];
  return sizes.flatMap((size) =>
    schemes.flatMap((scheme) => modes.map((mode) => ({ screen, size, scheme, mode }))),
  );
}

// One unit of the walk (screens that share a setup): the setup runs once, or once per size, and each of its
// screens is taken at the sizes of that run.
async function takeUnit(
  page: Page,
  unit: readonly CaptureScreen[],
  sizes: readonly Size[],
  call: Call,
): Promise<TakeEntry[]> {
  const first = unit[0];
  const setup = first?.shared ?? { run: first?.setup, perSize: first?.setupPerSize === true };
  const entries: TakeEntry[] = [];
  for (const group of setupGroups(
    setup.perSize,
    sizes.map((size) => ({ size })),
  )) {
    await setup.run?.(page);
    for (const screen of unit) {
      const shots = shotsOf(
        screen,
        group.map((g) => g.size),
        call.options.schemes ?? SCHEMES,
      );
      for (const shot of shots) entries.push(await takeOne(page, shot, call));
    }
  }
  return entries;
}

export async function capture(
  page: Page,
  screens: readonly CaptureScreen[],
  options: CaptureOptions,
): Promise<TakeEntry[]> {
  const list = chosen(screens, options.only);
  if (list.length === 0) throw new Error('there are no screens to capture');
  mkdirSync(options.out, { recursive: true });
  const earlier = earlierEntries(options.out, list);
  const call = { options, served: badgeCheck() };
  const entries: TakeEntry[] = [];
  for (const unit of unitsOf(list)) {
    entries.push(...(await takeUnit(page, unit, options.sizes ?? TAKE_SIZES, call)));
  }
  writeTake(options.out, [...earlier, ...entries]);
  return entries;
}
