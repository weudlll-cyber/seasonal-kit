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
import { stillRunning } from './probeBase.js';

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

// One frame of a held page clock, in ms of the page's time.
const FRAME_MS = 16;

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

// How a wait is made: its limit and the quiet moment (since v0.60.3 both can be given: the probe waits for no quiet moment
// and at most 2 s) and, where the caller holds the page's clock, that it does (K288).
export interface Wait {
  readonly limit?: number;
  readonly quiet?: number;
  readonly heldClock?: boolean;
}

// One look at the page after its next rendering: whether a fit is on its way and what still runs (null where the page
// cannot list its animations).
async function lookAt(
  page: Page,
  excused: readonly string[],
): Promise<{ fitting: boolean; moving: string[] | null }> {
  await rendered(page);
  const fitting = await page.evaluate(fitOnItsWay, FIT_PENDING);
  return { fitting, moving: await page.evaluate(stillRunning, excused) };
}

// Null when the screen is still; else what was moving when the limit was reached. The limit, the
// quiet moment and the steps are measured here, in the test's process.
export async function motionEnded(
  page: Page,
  meant: readonly IntendedMotion[] = [],
  wait: Wait = {},
): Promise<string | null> {
  const { limit, quiet, heldClock } = withDefaults(wait);
  for (const m of meant) {
    needsNumber(`the intended motion of "${m.selector}"`, m.decision);
  }
  const excused = meant.map((m) => m.selector);
  const start = Date.now();
  let calmSince = start;
  for (;;) {
    const { fitting, moving } = await lookAt(page, excused);
    if (moving === null) return null;
    const now = Date.now();
    // A fit that is on its way counts as moving: the screen is not fitted yet, whatever the animations say.
    if (moving.length > 0 || fitting) calmSince = now;
    else if (now - calmSince >= quiet) return null;
    if (now - start >= limit) return whatWasMoving(moving, fitting, heldClock);
    await pause(page, heldClock && fitting);
  }
}

const withDefaults = ({
  limit = MOTION_LIMIT_MS,
  quiet = MOTION_QUIET_MS,
  heldClock = false,
}: Wait): Required<Wait> => ({ limit, quiet, heldClock });

// The step between two looks. A held clock gives the page no frame, and the fit runs in one: while it is on its way the
// caller's clock is advanced by one frame, as a person's display would (K288), and only then (`advance`): a held clock
// stays held otherwise.
async function pause(page: Page, advance: boolean): Promise<void> {
  if (advance) await page.clock.runFor(FRAME_MS);
  await new Promise((done) => setTimeout(done, STEP_MS));
}

// What the limit's finding names: what moved, else the fit on its way, else the starts that never stopped. A fit that
// does not end names the held clock as a possible cause (K288): the fit runs in an animation frame.
function whatWasMoving(moving: readonly string[], fitting: boolean, heldClock: boolean): string {
  if (moving.length > 0) return moving.join(', ');
  if (!fitting) return 'animations kept starting';
  return heldClock
    ? 'the fit (the held clock was advanced frame by frame and the fit did not end)'
    : 'the fit (if the page clock is held, `page.clock.pauseAt`, no frame comes: pass `{ heldClock: true }` so the wait advances it)';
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
