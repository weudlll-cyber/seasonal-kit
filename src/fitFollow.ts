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
 *                 Every fitting runs in the next frame, never inside an observer's own delivery.
 * Source:         new in the kit (K168, Bingo §27), moved out of ./fit `watchFit`.
 */

// How many fittings in a row the fit's own echoes may ask for, and how long after a fitting a new
// size still counts as its echo.
const MAX_OWN = 3;
const OWN_MS = 1000;

const sizeOf = (box: HTMLElement): string =>
  `${String(box.clientWidth)}x${String(box.clientHeight)}`;

export interface Follow {
  // Fit now (the first fitting), and note the box's size as it is left.
  readonly fit: () => void;
  // A reason from outside to fit in the next frame (a view, font or window notification).
  readonly reason: () => void;
  // The box's size may have changed (the ResizeObserver's delivery).
  readonly resized: () => void;
  // The visual viewport changed: the box's size, if changed, is a reason from outside.
  readonly viewport: () => void;
  // Drop a fitting waiting for the next frame.
  readonly cancel: () => void;
}

export function follow(box: HTMLElement, run: () => void): Follow {
  let frame = 0;
  let size = '';
  let lastFit = 0;
  let outside = false;
  let streak = 0;
  const fit = (): void => {
    // A fitting for a reason from outside starts the count of echoes again.
    if (outside) streak = 0;
    run();
    size = sizeOf(box);
    lastFit = performance.now();
    outside = false;
  };
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(fit);
  };
  const resized = (): void => {
    const now = sizeOf(box);
    if (now === size) return;
    size = now;
    streak = !outside && performance.now() - lastFit < OWN_MS ? streak + 1 : 0;
    if (streak <= MAX_OWN) later();
  };
  return {
    fit,
    reason: () => {
      outside = true;
      later();
    },
    resized,
    viewport: () => {
      if (sizeOf(box) !== size) outside = true;
      resized();
    },
    cancel: () => {
      cancelAnimationFrame(frame);
    },
  };
}
