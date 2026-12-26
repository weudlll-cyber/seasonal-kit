/**
 * @file   src/testing/sweepMotion.ts
 * @brief  The testing entry's one wait for motion: a screen is judged, or pictured, when nothing
 *         that ends is still moving.
 *
 * Responsibility: `motionEnded(page)` waits until no animation or transition that ends is running
 *                 and none has started for a quiet moment (so one that begins late, after the
 *                 first look, is waited for too). One that repeats for ever, or is paused, is
 *                 left alone, and so is what a game declares (`IntendedMotion`, since v0.40.0: a
 *                 selector and the owner's decision with its number; one without is refused).
 *                 After the limit it gives up and says what still moves
 *                 (`stillMoving` words it): ./sweep reports that, ./screens `settle` throws it.
 *                 One that starts after the quiet moment is not seen. The time is the test's own
 *                 (since v0.40.0), so a page whose clock is held (`page.clock.pauseAt`) is waited
 *                 for like any other: CSS animations and transitions run on the browser's own
 *                 timeline, which a held clock does not stop, while motion a script drives stands
 *                 still and counts as still.
 * Depends on:     ../fitFollow, ./decision; @playwright/test (types)
 * Source:         ./sweep (`motionEnded`, v0.36.0), rewritten (v0.39.0) after Bingo Royale's
 *                 report that an animation started while the screen was judged.
 */
import type { Page } from '@playwright/test';

import { needsNumber } from './decision.js';

const MOTION_LIMIT_MS = 5000;
// So long must nothing move before the screen counts as still: past the fit's second look after a
// resize (../fitFollow), which may lay a game's parts out anew (since v0.64.4).
export const MOTION_QUIET_MS = 450;

// The words for a screen that did not come to rest, in the sweep's finding and settle's error.
export const stillMoving = (moving: string, limit = MOTION_LIMIT_MS): string =>
  `still moving after ${String(limit / 1000)} s: ${moving}`;

// So long between two looks at the page.
const STEP_MS = 50;

// A part a game's owner decided keeps moving: its motion, and that of what it holds, is excused.
export interface IntendedMotion {
  readonly selector: string;
  // The owner's decision, with its number.
  readonly decision: string;
}

// In the page: what still moves, by name, those declared apart; null where the page cannot list
// its animations. It only reads: no clock and no timer of the page's own, which a test may hold.
function stillRunning(excused: readonly string[]): string[] | null {
  if (typeof document.getAnimations !== 'function') return null;
  const partOf = (a: Animation): Element | null =>
    (a.effect as { target?: Element | null } | null)?.target ?? null;
  const named = (a: Animation): string => {
    const part = partOf(a);
    if (part === null) return 'an animation';
    return [part.tagName.toLowerCase(), ...[...part.classList].slice(0, 1)].join('.');
  };
  // One that a scroll drives (the sign's fade of what comes into the strip, v0.67.4) moves with the scroll, never by
  // itself: it is no motion to wait for. Its timeline (a `ScrollTimeline` or a `ViewTimeline`, which the types here do not
  // have) has a `source`; the document's has none. One with no timeline at all (the foot shadow of a box with no
  // child to time it by, or whose last child is not shown: the name finds nothing) stays pending and never moves.
  const byScroll = (a: Animation): boolean =>
    a.timeline === null || Reflect.has(a.timeline, 'source');
  return document
    .getAnimations()
    .filter(
      (a) =>
        (a.playState === 'running' || a.pending) &&
        !byScroll(a) &&
        a.effect?.getComputedTiming().endTime !== Infinity &&
        !excused.some((selector) => partOf(a)?.closest(selector)),
    )
    .map(named);
}

// Null when the screen is still; else what was moving when the limit was reached. The limit, the
// quiet moment (since v0.60.3 both can be given: the probe waits for no quiet moment and at most 2 s)
// and the steps are measured here, in the test's process.
export async function motionEnded(
  page: Page,
  meant: readonly IntendedMotion[] = [],
  limit = MOTION_LIMIT_MS,
  quiet = MOTION_QUIET_MS,
): Promise<string | null> {
  for (const m of meant) {
    needsNumber(`the intended motion of "${m.selector}"`, m.decision);
  }
  const excused = meant.map((m) => m.selector);
  const start = Date.now();
  let calmSince = start;
  for (;;) {
    const moving = await page.evaluate(stillRunning, excused);
    if (moving === null) return null;
    const now = Date.now();
    if (moving.length > 0) calmSince = now;
    else if (now - calmSince >= quiet) return null;
    if (now - start >= limit) {
      return moving.length > 0 ? moving.join(', ') : 'animations kept starting';
    }
    await new Promise((done) => setTimeout(done, STEP_MS));
  }
}
