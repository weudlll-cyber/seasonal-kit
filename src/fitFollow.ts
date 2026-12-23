/**
 * @file   src/fitFollow.ts
 * @brief  When a fit fits again: what a notification asks for, and the bound on the fit's own echoes.
 *
 * Responsibility: `follow(box, run)` keeps what ./fit `watchFit` needs to decide whether a
 *                 notification is a reason to fit (`run`) again: the box's size as the last fitting
 *                 left it, when that was, and whether a reason from outside (the window, a font, the
 *                 view, the visual viewport) came since. A new size of the box that follows a fitting
 *                 with nothing outside it to explain it is the fitting's own doing: the scale changed
 *                 what sizes the box (a docked box under bars that grow, a console that reads the
 *                 screen's size). The size the fitting itself left is noted, so it is not a reason,
 *                 and a size that still follows within a second of it, with no reason from outside, fits
 *                 again at most three times in a row. A reason from outside, or a size that comes
 *                 later, starts the count again (since v0.60.2, K168: a box that answers the scale with
 *                 a new size every time ran a fit for 30 minutes at full CPU in Bingo's host console).
 *                 Since v0.64.0 content that grows past its box while the box keeps its size (a later
 *                 badge, a longer name, another digit; Bingo D) is such a change too, by the same
 *                 rules.
 *                 A fitting runs in the next frame, never inside a size observer's own delivery, with one
 *                 exception that is no delivery: after a change of the page's content that gave the box a
 *                 new size, it runs at once (`mutated`, since v0.63.0, BACKLOG 155), before the browser
 *                 paints, so a box that shrinks because a part appeared beside it is never shown with the
 *                 screen over it. The next frame came too late: the over screen stayed painted for as long
 *                 as the fitting took.
 *                 Since v0.64.0 (BACKLOG 161) a fitting for a reason from outside is followed by one more
 *                 look a moment later: a game renders its new layout a task after a resize, and content
 *                 that became smaller in a box of the same size is no notification at all, so the scale
 *                 found for the old layout stayed. A look that finds nothing smaller writes nothing
 *                 (./fitMemory).
 * Source:         new in the kit (K168, Bingo §27), moved out of ./fit `watchFit`.
 */

// How many fittings in a row the fit's own echoes may ask for, and how long after a fitting a new
// size still counts as its echo.
const MAX_OWN = 3;
const OWN_MS = 1000;
// How long after a fitting for a reason from outside the one more look comes.
export const AGAIN_MS = 300;

const sizeOf = (box: HTMLElement): string =>
  `${String(box.clientWidth)}x${String(box.clientHeight)}`;

export interface Follow {
  // Fit now (the first fitting), and note the box's size as it is left.
  readonly fit: () => void;
  // A reason from outside to fit in the next frame (a view, font or window notification).
  readonly reason: () => void;
  // A drawing's least height changed (./drawingBox): what draws may answer the fit, so it is bounded as
  // the fit's own echo is, and always in the next frame.
  readonly own: () => void;
  // The box's size may have changed (the ResizeObserver's delivery).
  readonly resized: () => void;
  // The page's content changed (a MutationObserver's delivery): a new size of the box is fitted now.
  readonly mutated: () => void;
  // The visual viewport changed: the box's size, if changed, is a reason from outside.
  readonly viewport: () => void;
  // Drop a fitting waiting for the next frame, and the look after one.
  readonly cancel: () => void;
}

// Running a fitting and noting what it left behind.
function fitter(box: HTMLElement, run: () => void, over: () => number) {
  // The box's size, what spilled over (only more than that is a change) and when.
  const last = { size: '', spilled: 0, at: 0 };
  let again: ReturnType<typeof setTimeout> | undefined;
  const once = (): void => {
    run();
    last.size = sizeOf(box);
    last.spilled = over();
    last.at = performance.now();
  };
  return {
    last,
    // A fitting for a reason from outside is looked at once more when what answers that reason has
    // had its turn.
    fit: (outside: boolean): void => {
      if (outside) {
        clearTimeout(again);
        again = setTimeout(once, AGAIN_MS);
      }
      once();
    },
    cancel: (): void => {
      clearTimeout(again);
    },
  };
}

// Whether the box's screen stands at its fit floor (./fitScroll marks the fitted root, which is the box or in it).
const atFloor = (box: HTMLElement): boolean =>
  box.closest('[data-sk-fit-floor]') !== null || box.querySelector('[data-sk-fit-floor]') !== null;

// Whether nothing changed: the box's size, and what its content holds past its boxes. Content that holds less is no
// notification, except at the floor (v0.67.0): the lists give way to their first row after the fitting, and what that
// frees is no size change (the strip's border made one, and with it the fit looked again by accident).
function unchanged(
  box: HTMLElement,
  last: { size: string; spilled: number },
  spills: number,
): boolean {
  if (sizeOf(box) !== last.size || spills > last.spilled) return false;
  return spills === last.spilled || !atFloor(box);
}

// `over` says how much the screen's content holds past its boxes now.
export function follow(box: HTMLElement, run: () => void, over: () => number): Follow {
  const fitted = fitter(box, run, over);
  const { last } = fitted;
  let frame = 0;
  let outside = false;
  let streak = 0;
  const fit = (): void => {
    if (outside) streak = 0; // A reason from outside starts the count of echoes again.
    const asked = outside;
    outside = false;
    fitted.fit(asked);
  };
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  const atOnce = (): void => {
    cancelAnimationFrame(frame);
    fit();
  };
  // A new size of the box, or content that grew in it: `run` says when to fit; the fit's own echoes
  // are bounded.
  const bounded = (run: () => void): void => {
    streak = !outside && performance.now() - last.at < OWN_MS ? streak + 1 : 0;
    if (streak <= MAX_OWN) run();
  };
  const changed = (run: () => void): void => {
    const now = sizeOf(box);
    const spills = over();
    if (unchanged(box, last, spills)) return;
    last.size = now;
    last.spilled = spills;
    bounded(run);
  };
  const resized = (): void => {
    changed(later);
  };
  return {
    fit,
    reason: () => {
      outside = true;
      later();
    },
    own: () => {
      bounded(later);
    },
    resized,
    mutated: () => {
      changed(atOnce);
    },
    viewport: () => {
      if (sizeOf(box) !== last.size) outside = true;
      resized();
    },
    cancel: () => {
      cancelAnimationFrame(frame);
      fitted.cancel();
    },
  };
}
