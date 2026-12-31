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
import { type IntendedOverlap, type ProbeDeclarations } from './probe.js';
import { type Size, type Theme } from './screens.js';
import type { AxeFinder } from './sweepAxe.js';
import { type Check } from './sweepChecks.js';
import { type VisibleFloor } from './sweepFloors.js';
import { type IntendedMotion } from './sweepMotion.js';
import { type SharedSetup } from './sweepShare.js';
export type Allowed = string | {
    readonly finding: string;
    readonly onlyNotVisible: true;
};
export interface SweepScreen {
    readonly name: string;
    readonly open: (page: Page) => Promise<void>;
    readonly setup?: (page: Page) => Promise<void>;
    readonly setupPerSize?: boolean;
    readonly shared?: SharedSetup;
    readonly floors?: readonly VisibleFloor[];
    readonly intendedOverlaps?: readonly IntendedOverlap[];
    readonly intendedMotion?: readonly IntendedMotion[];
    readonly advanceClockMs?: number;
    readonly allow?: readonly Allowed[];
}
export interface SweepOptions extends ProbeDeclarations {
    readonly axe: AxeFinder | false;
    readonly sizes?: readonly Size[];
    readonly edges?: readonly Size[];
    readonly fonts?: readonly number[];
    readonly themes?: readonly Theme[];
    readonly targetPx?: number;
    readonly note?: (line: string) => void;
    readonly checks?: readonly Check[];
    readonly shard?: string;
    readonly balance?: string;
    readonly times?: string;
    readonly progressEveryMs?: number;
}
export declare function sweep(page: Page, screens: readonly SweepScreen[], options: SweepOptions): Promise<number>;
