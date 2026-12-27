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
 *                 A fit that is still on its way counts as moving (K281): the fit marks the root, and a list that measures
 *                 itself, with `data-sk-fit-pending` from the call for a fitting until the last one of the chain has run, and
 *                 each look first waits for the next rendering, where a resize or a change of content reaches the
 *                 fit's observers, so a look straight after `setViewportSize` does not catch a screen the fit is still
 *                 laying out. No fixed time: the sweep, the capture, the probe and `settle` all wait on this.
 *                 After the limit it gives up and says what still moves
 *                 (`stillMoving` words it): ./sweep reports that, ./screens `settle` throws it.
 *                 One that starts after the quiet moment is not seen. The time is the test's own
 *                 (since v0.40.0), so a page whose clock is held (`page.clock.pauseAt`) is waited
 *                 for like any other: CSS animations and transitions run on the browser's own
 *                 timeline, which a held clock does not stop, while motion a script drives stands
 *                 still and counts as still.
 * Depends on:     ./decision; @playwright/test (types)
 * Source:         ./sweep (`motionEnded`, v0.36.0), rewritten (v0.39.0) after Bingo Royale's
 *                 report that an animation started while the screen was judged.
 */
import type { Page } from '@playwright/test';

import { FIT_PENDING } from '../refit.js';
import { needsNumber } from './decision.js';

const MOTION_LIMIT_MS = 5000;
// So long must nothing move before the screen counts as still: an animation that starts a little after the last
// one ended (since v0.64.4). That the fit has settled is no matter of this time: the fit says so itself
// (`data-sk-fit-pending`, ../refit, K281), and a look waits for that.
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

// So long the page may take to render before a look goes on without it: a page that renders nothing (a hidden one)
// never answers. Not a wait the look needs: it goes on at once when the rendering has run.
const RENDER_GUARD_MS = 2000;

// In the page: the next rendering. A resize or a change of content reaches the fit's observers in it, not before the
// test's call returned, so a look straight after `setViewportSize` saw no fit on its way yet (K281). An observer of the
// look's own, made after the fit's, is delivered after them: it says that rendering has run. It needs no clock, which a
// test may hold.
function afterRendering(): Promise<void> {
  if (typeof ResizeObserver === 'undefined') return Promise.resolve();
  return new Promise((done) => {
    const watch = new ResizeObserver(() => {
      watch.disconnect();
      done();
    });
    watch.observe(document.documentElement);
  });
}

// In the page: whether a fit is on its way, an element carrying the mark `FIT_PENDING` (../refit).
const fitOnItsWay = (mark: string): boolean => document.querySelector(`[${mark}]`) !== null;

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
  // One that a scroll drives (the foot shadow of a list, v0.67.4) moves with the scroll, never by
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
    await rendered(page);
    const fitting = await page.evaluate(fitOnItsWay, FIT_PENDING);
    const moving = await page.evaluate(stillRunning, excused);
    if (moving === null) return null;
    const now = Date.now();
    // A fit that is on its way counts as moving: the screen is not fitted yet, whatever the animations say.
    if (moving.length > 0 || fitting) calmSince = now;
    else if (now - calmSince >= quiet) return null;
    if (now - start >= limit) return whatWasMoving(moving, fitting);
    await new Promise((done) => setTimeout(done, STEP_MS));
  }
}

// What the limit's finding names: what moved, else the fit on its way, else the starts that never stopped.
function whatWasMoving(moving: readonly string[], fitting: boolean): string {
  if (moving.length > 0) return moving.join(', ');
  return fitting ? 'the fit' : 'animations kept starting';
}

// The page has rendered once, or the guard has passed (a page that renders nothing).
async function rendered(page: Page): Promise<void> {
  let guard: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<void>((done) => {
    guard = setTimeout(done, RENDER_GUARD_MS);
  });
  try {
    await Promise.race([page.evaluate(afterRendering), late]);
  } finally {
    clearTimeout(guard);
  }
}
