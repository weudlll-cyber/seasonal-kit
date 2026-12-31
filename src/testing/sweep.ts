/* eslint-disable max-lines -- the sweep's walk (its looks, checks and findings) reads in order in one file; split, its steps would be found in three places */
/**
 * @file   src/testing/sweep.ts
 * @brief  A game's screens at every size, at 100 % and 200 % root font, in light and, for
 *         contrast, in dark: one call that fails with everything it found.
 *
 * Responsibility: `sweep(page, screens, options)` walks each named screen through the sizes (default
 *                 ./screens `SWEEP_SIZES`, plus the game's `edges`) and the root fonts (16 and
 *                 32 px) in light, and once in dark at 1280x720 and 390x844 with 16 px (K128). With
 *                 `sizes` or `themes` of its own, every size and font in every theme (both unless
 *                 named). In each look it sets the window, lets the screen open itself (`open`,
 *                 which navigates and waits for what it needs), sets the root font and says so to
 *                 the page (the event `sk-root-font` on `document`, `detail.fontSize` in px, once
 *                 for each setting, since v0.42.0), sets the theme, waits for stillness
 *                 (./sweepMotion), probes (./probe), counts the floors, and waits for stillness
 *                 again (since v0.40.0) before it runs `axe`. It throws one error listing every
 *                 finding with its screen, size, font and theme, and returns how many combinations
 *                 it saw. `axe` is the game's own (so the kit depends on nothing; ./sweepAxe
 *                 `axeFinder`); `false` turns it off, by name. A screen may exempt a finding it
 *                 knows with `allow` (a text that is part of the finding), which the report then
 *                 leaves out. Since v0.36.0 a screen whose `open` fails is reported as a finding
 *                 and the walk goes on, and finite animations and transitions end before the
 *                 screen is probed (./sweepMotion; what still moves at its limit is a finding).
 *                 Since v0.38.0 a screen may have a `setup`, run once before its looks (a fresh
 *                 sign-in, say, where many looks would pass a server's request limit), or since
 *                 v0.43.0 once per window size (`setupPerSize`), and `floors`: at least so many
 *                 items wholly in sight. Since v0.43.0 a walk with `sizes` of its own leaves out a floor whose sizes it does
 *                 not look at, and says so (`note`). Since v0.47.0 `checks` chooses what a run
 *                 checks (./sweepChecks: `probe`, `floors`, `axe`, `contrast`; the full run when
 *                 unset), and screens that carry one `shared` setup (./sweepShare `sharedSetup`) are
 *                 looked at from one run of it. Since v0.54.0 `shard: 'i/n'` (or SK_SWEEP_SHARD)
 *                 walks one part of the units (./sweepShard; since v0.56.0 over all calls), for CI. Since
 *                 v0.69.0 the parts are split by the seconds an earlier run measured (`balance`,
 *                 SK_SWEEP_BALANCE; ./sweepTimes), the seconds of this run go to `times` (SK_SWEEP_TIMES)
 *                 after each unit, and a line says the part, the look and the elapsed seconds at least
 *                 every minute (./sweepProgress), so a run that hangs shows where it was.
 * Depends on:     ./probe, ./screens, ./sweepAxe, ./sweepChecks, ./sweepFloors, ./sweepMotion,
 *                 ./sweepShard, ./sweepShare, ./probeBase, ./sweepLines;
 *                 @playwright/test (types)
 * Source:         seasonal-bingo-royale e2e/acceptance/websiteSweep.ts and the size x font loop
 *                 pasted into its e2e specs, at 8d20904 (e.g. adminAccounts.spec.ts `expectFits`).
 */
import type { Page } from '@playwright/test';

import { ROOT_FONT_EVENT } from '../refit.js';

import { probe, type IntendedOverlap, type ProbeDeclarations } from './probe.js';
import { notVisible } from './probeBase.js';
import {
  applyTheme,
  DARK_WINDOWS,
  SWEEP_SIZES,
  sizeName,
  type Size,
  type Theme,
} from './screens.js';
import type { AxeFinder } from './sweepAxe.js';
import { checksOf, type Check, type Checks } from './sweepChecks.js';
import { floorLines, leftOut, uncheckedFloors, type VisibleFloor } from './sweepFloors.js';
import { motionEnded, stillMoving, type IntendedMotion } from './sweepMotion.js';
import { linesOf } from './sweepLines.js';
import { startProgress, type Progress } from './sweepProgress.js';
import { shardUnits } from './sweepShard.js';
import { setupGroups, unitsOf, type SharedSetup } from './sweepShare.js';
import { keyOf, readTimes, weigher, writeTimes } from './sweepTimes.js';

// A finding a screen accepts: a part of its text, or such a part only where nothing of the
// element can be seen (since v0.39.0): the same finding on a visible one is still reported.
export type Allowed = string | { readonly finding: string; readonly onlyNotVisible: true };

export interface SweepScreen {
  readonly name: string;
  readonly open: (page: Page) => Promise<void>;
  // Runs once before the screen's first look. Where it fails, the screen is not looked at.
  readonly setup?: (page: Page) => Promise<void>;
  // `setup` runs before each window size's looks instead, which its fonts and themes share; where
  // it fails, that size is not looked at.
  readonly setupPerSize?: boolean;
  // One setup for several screens (./sweepShare `sharedSetup`, since v0.47.0): these screens are
  // looked at one after another from one run of it. Not together with `setup`.
  readonly shared?: SharedSetup;
  readonly floors?: readonly VisibleFloor[];
  // Overlaps an owner decided on, each with its decision's number.
  readonly intendedOverlaps?: readonly IntendedOverlap[];
  // Parts an owner decided keep moving, each with its decision's number.
  readonly intendedMotion?: readonly IntendedMotion[];
  // The compare tool only (since v0.60.6): how far the page's clock moves, in ms, after the screen
  // opened and before its pictures, for a screen that advances on time (a ceremony that ends after
  // some seconds). The page's clock stands at `COMPARE_INSTANT` while it opens, so what the screen
  // starts counts from there; the sweep ignores this. Default: the clock does not move.
  readonly advanceClockMs?: number;
  // Findings this screen is known to have and accepts.
  readonly allow?: readonly Allowed[];
}

export interface SweepOptions extends ProbeDeclarations {
  readonly axe: AxeFinder | false;
  // The game's own list instead of `SWEEP_SIZES`; every look is then walked in both themes
  // unless `themes` says otherwise.
  readonly sizes?: readonly Size[];
  // Sizes walked besides the list: one just below each width or height where the game's own
  // layout switches, the tighter side (K129).
  readonly edges?: readonly Size[];
  readonly fonts?: readonly number[];
  // `['light', 'dark']` with nothing else set is the walk through every theme at every size.
  readonly themes?: readonly Theme[];
  // The least width and height of a control, in px. Default 44.
  readonly targetPx?: number;
  // Where the sweep says what it left out. Default: a line on the error stream.
  readonly note?: (line: string) => void;
  // What a run checks (since v0.47.0): any of `probe`, `floors`, `axe` (all its rules) and
  // `contrast` (its colour-contrast rule alone). Unset, the full run. A narrowed re-check names
  // only what a fix can have changed.
  readonly checks?: readonly Check[];
  // One part of the walk (since v0.54.0): `i/n` walks every n-th unit (./sweepShard). Unset, the
  // environment's SK_SWEEP_SHARD, else the whole walk.
  readonly shard?: string;
  // The seconds each unit took in an earlier run (since v0.69.0, a file of `{ "<screen names joined by +>": seconds }`,
  // ./sweepTimes): the parts are then split by those, not by count. Unset, the environment's SK_SWEEP_BALANCE, else by count.
  readonly balance?: string;
  // Where this process writes the seconds its units took (a file of the same shape), after each unit. Unset, the
  // environment's SK_SWEEP_TIMES, else nowhere.
  readonly times?: string;
  // The longest time between two progress lines (ms; since v0.69.0, ./sweepProgress). Default one minute.
  readonly progressEveryMs?: number;
}

// One run of the sweep: its options and the checks they come to.
interface Run {
  readonly options: SweepOptions;
  readonly checks: Checks;
  readonly progress: Progress;
  // Where the seconds of each unit are written after it, if anywhere.
  readonly timesFile: string | undefined;
}

// What this process's units took so far, over every call (a part is one process).
const measured: Record<string, number> = {};

interface Look {
  readonly size: Size;
  readonly font: number;
  readonly theme: Theme;
}

// An error's first line: the rest is a call log or a stack.
const firstLine = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).split('\n')[0] ?? '';

function allows(known: Allowed, line: string): boolean {
  if (typeof known === 'string') return line.includes(known);
  return line.includes(known.finding) && line.endsWith(notVisible());
}

// What still moves when the wait gives up, as a finding; nothing on a still screen.
async function motionLines(page: Page, meant: readonly IntendedMotion[] = []): Promise<string[]> {
  const moving = await motionEnded(page, meant);
  return typeof moving === 'string' ? [stillMoving(moving)] : [];
}

// axe's findings, on a screen that came to rest again: the probe takes its time, and a fade a
// game's timer starts meanwhile would be judged as poor contrast. `contrast` asks for that rule
// alone (the kit's finder runs only it; a finder of the game's own is filtered to it).
async function axeLines(
  page: Page,
  axe: AxeFinder | false,
  mode: Checks['axe'],
  meant: readonly IntendedMotion[] = [],
): Promise<string[]> {
  if (axe === false || mode === false) return [];
  const moving = await motionLines(page, meant);
  if (mode === 'full') return [...moving, ...(await axe(page)).map((v) => `axe: ${v}`)];
  const seen = await axe(page, { contrastOnly: true });
  return [
    ...moving,
    ...seen.filter((v) => v.startsWith('color-contrast:')).map((v) => `axe: ${v}`),
  ];
}

// One screen in one look: opened afresh, so a layout that measures on load sees the real size.
async function findingsOf(
  page: Page,
  screen: SweepScreen,
  look: Look,
  run: Run,
): Promise<string[]> {
  const { options, checks } = run;
  await page.setViewportSize(look.size);
  const where = `${screen.name} ${sizeName(look.size)} ${String(look.font)}px ${look.theme}`;
  run.progress.at(where);
  // A screen that does not open is a finding of its own; the others are still seen.
  try {
    await screen.open(page);
  } catch (error) {
    return [`${where}: did not open: ${firstLine(error)}`];
  }
  // A page's own size logic hears that the root font changed: nothing else tells it so.
  await page.evaluate(
    ([px, event]) => {
      document.documentElement.style.fontSize = `${String(px)}px`;
      document.dispatchEvent(new CustomEvent(event, { detail: { fontSize: px } }));
    },
    [look.font, ROOT_FONT_EVENT] as const,
  );
  await applyTheme(page, look.theme);
  // A pixel off the height and back: parts that measure on a resize (fitted screens) measure again.
  await page.setViewportSize({ ...look.size, height: look.size.height - 1 });
  await page.setViewportSize(look.size);
  // The wait's quiet moment gives resize observers their frames to run and paint, too.
  const found = [
    ...(await motionLines(page, screen.intendedMotion)),
    ...(checks.probe
      ? linesOf(
          await probe(page, options.targetPx, screen.intendedOverlaps, {
            ...options,
            intendedMotion: screen.intendedMotion ?? [],
          }),
        )
      : []),
    ...(checks.floors ? await floorLines(page, screen.floors ?? [], look) : []),
    ...(await axeLines(page, options.axe, checks.axe, screen.intendedMotion)),
  ];
  // The same part may still move at both waits: said once.
  return [...new Set(found)]
    .filter((line) => !(screen.allow ?? []).some((known) => allows(known, line)))
    .map((line) => `${where}: ${line}`);
}

// The default walk's looks in dark, for contrast: layout is the same in both themes (K128).
const DARK_LOOKS: readonly Look[] = DARK_WINDOWS.map((size) => ({ size, font: 16, theme: 'dark' }));

function looksOf(options: SweepOptions): Look[] {
  // A game that names its sizes or themes gets every combination, as before K128.
  const own = options.sizes !== undefined || options.themes !== undefined;
  const themes: readonly Theme[] = options.themes ?? (own ? ['light', 'dark'] : ['light']);
  const sizes = [...(options.sizes ?? SWEEP_SIZES), ...(options.edges ?? [])];
  const fonts = options.fonts ?? [16, 32];
  const walked = sizes.flatMap((size) =>
    fonts.flatMap((font) => themes.map((theme) => ({ size, font, theme }))),
  );
  return own ? walked : [...walked, ...DARK_LOOKS.filter((dark) => fonts.includes(dark.font))];
}

// The setup of a unit of screens: a shared one, or the one screen's own.
function setupOf(unit: readonly SweepScreen[]): {
  readonly run: ((page: Page) => Promise<void>) | undefined;
  readonly perSize: boolean;
  readonly what: string;
} {
  const first = unit[0];
  if (first?.shared !== undefined) {
    return { ...first.shared, what: unit.map((s) => s.name).join(', ') };
  }
  return { run: first?.setup, perSize: first?.setupPerSize === true, what: first?.name ?? '' };
}

// Every look of the screens of one unit (one screen, or those of one shared setup), each group of
// looks after one run of the setup.
async function unitFindings(
  page: Page,
  unit: readonly SweepScreen[],
  looks: readonly Look[],
  run: Run,
): Promise<string[]> {
  const findings: string[] = [];
  const setup = setupOf(unit);
  const kind = unit[0]?.shared === undefined ? 'its setup' : 'its shared setup';
  for (const group of setupGroups(setup.perSize, looks)) {
    try {
      await setup.run?.(page);
    } catch (error) {
      const at = setup.perSize ? ` ${group.map((l) => sizeName(l.size))[0] ?? ''}` : '';
      findings.push(`${setup.what}${at}: ${kind} failed: ${firstLine(error)}`);
      continue;
    }
    for (const screen of unit) {
      for (const look of group) findings.push(...(await findingsOf(page, screen, look, run)));
    }
  }
  return findings;
}

// Where a note goes when the caller gave none: the run's own error stream.
function toStderr(line: string): void {
  process.stderr.write(`${line}\n`);
}

// A floor that no look checks would pass for ever, like a sweep with nothing to see. A walk with
// sizes of its own is narrowed on purpose: there a floor of other sizes is left out, and said.
function refuseUnchecked(
  screens: readonly SweepScreen[],
  looks: readonly Look[],
  options: SweepOptions,
): void {
  const note = options.note ?? toStderr;
  for (const screen of screens) {
    for (const floor of uncheckedFloors(screen.floors ?? [], looks)) {
      const what = `${screen.name}’s floor "${floor.selector}" (${floor.decision})`;
      if (options.sizes === undefined || !leftOut(floor, looks)) {
        throw new Error(`${what} is checked at no look`);
      }
      note(`sweep: ${what} is left out: none of its sizes is in this walk`);
    }
  }
}

// Every unit, one after another, each timed; the times go to `timesFile` after each unit, so a part that is cut short
// still leaves what it finished. The progress lines stop with the walk, however it ends.
async function walkUnits(
  page: Page,
  units: readonly (readonly SweepScreen[])[],
  looks: readonly Look[],
  run: Run,
): Promise<string[]> {
  const { timesFile } = run;
  const findings: string[] = [];
  try {
    for (const unit of units) {
      const began = Date.now();
      findings.push(...(await unitFindings(page, unit, looks, run)));
      measured[keyOf(unit)] = Math.round((Date.now() - began) / 100) / 10;
      if (timesFile !== undefined && timesFile !== '') writeTimes(timesFile, measured);
    }
  } finally {
    run.progress.stop();
  }
  return findings;
}

export async function sweep(
  page: Page,
  screens: readonly SweepScreen[],
  options: SweepOptions,
): Promise<number> {
  const looks = looksOf(options);
  // Nothing to look at would pass every time.
  if (screens.length === 0 || looks.length === 0) throw new Error('the sweep has nothing to see');
  const checks = checksOf(options.checks, options.axe !== false);
  // One part (`shard`, or SK_SWEEP_SHARD), counted over the process's calls; none may fall here. The parts are
  // split by the seconds an earlier run measured (`balance`, or SK_SWEEP_BALANCE), by count where there are none.
  const part = options.shard ?? process.env['SK_SWEEP_SHARD'];
  const weigh = weigher(readTimes(options.balance ?? process.env['SK_SWEEP_BALANCE']));
  const units = shardUnits(unitsOf(screens), part, (unit) => weigh(keyOf(unit)));
  const walked = units.flat();
  // A floor no look checks would pass for ever; a run that leaves the floors out checks none.
  if (checks.floors) refuseUnchecked(walked, looks, options);
  const say = options.note ?? toStderr;
  const progress = startProgress(part || 'all', say, options.progressEveryMs);
  const timesFile = options.times ?? process.env['SK_SWEEP_TIMES'];
  const findings = await walkUnits(page, units, looks, { options, checks, progress, timesFile });
  if (findings.length > 0) {
    throw new Error(`the sweep found ${String(findings.length)}:\n${findings.join('\n')}`);
  }
  return walked.length * looks.length;
}
