/**
 * @file   src/testing/playWindows.ts
 * @brief  The windows a played match is watched in (K171, K172): the daytime set and the nightly set.
 *
 * Responsibility: `PLAY_DAY` is the owner's two windows at 150 % (from the compare sizes) and the
 *                 phone; it takes minutes and is run locally after a change. `PLAY_NIGHT` adds more
 *                 windows and a 24 and a 32 px root font at the owner's windows; it runs on GitHub.
 *                 `playWindows(set, part)` is the set's windows, or part `i/n` of them (the sweep's
 *                 parts, ./sweepShard), so a nightly run can be split over jobs, each with a match of
 *                 its own. `windowName` words a window for the report.
 * Depends on:     ./compareCapture, ./screens (the phone and the sweep's windows), ./sweepShard
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import { COMPARE_SIZES } from './compareCapture.js';
import { PHONE, SWEEP_SIZES, type Size } from './screens.js';
import { partOf } from './sweepShard.js';

export interface PlayWindow extends Size {
  // The browser's font size in px (the root font a player set); the browser's own where not given.
  readonly font?: number;
}

const OWNER = COMPARE_SIZES.filter((size) => size.scale === 1.5);

export const PLAY_DAY: readonly PlayWindow[] = [...OWNER, PHONE];

// The sweep's windows of one width (./screens `SWEEP_SIZES`), so a change of its sizes changes the
// night's match too (audit 10-3).
const sweepWindow = (width: number): readonly Size[] =>
  SWEEP_SIZES.filter((size) => size.width === width);

export const PLAY_NIGHT: readonly PlayWindow[] = [
  ...PLAY_DAY,
  ...sweepWindow(1024).map((size) => ({ ...size, scale: 1.5 })),
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
  ...sweepWindow(1920),
  { width: 360, height: 800 },
  ...sweepWindow(320),
  ...OWNER.flatMap((size) => [24, 32].map((font) => ({ ...size, font }))),
];

export const windowName = (w: PlayWindow): string =>
  `${String(w.width)}x${String(w.height)}` +
  (w.scale === undefined ? '' : ` @${String(w.scale)}`) +
  (w.font === undefined ? '' : ` ${String(w.font)}px`);

export function playWindows(set: string, part: string | undefined): readonly PlayWindow[] {
  if (set !== 'day' && set !== 'night') {
    throw new Error(`the window set "${set}" is not "day" or "night"`);
  }
  return partOf(set === 'day' ? PLAY_DAY : PLAY_NIGHT, part);
}
