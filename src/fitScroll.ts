/**
 * @file   src/fitScroll.ts
 * @brief  What a fitted screen says about itself after its fit: `data-sk-fit="fit"` or, as the last
 *         resort, `data-sk-fit="scroll"` (K168, v0.60.0).
 *
 * Responsibility: `markFit(root, box, scrolls)` marks the fitted root `fit` where its fixed parts fit
 *                 the box, `scroll` where even the scale floor leaves them over it. A scrolling
 *                 screen scrolls as a whole: the box that must hold it carries the same mark (when
 *                 it is not the root), ../css/fit.css makes it scroll whatever `overflow` a game
 *                 gave it, and it is a kit scroll box (`sk-scroll-box`: the thin scrollbar and
 *                 "More below", ../css/scroll-box.css) watched by ./scrollMore. Nothing is cut and
 *                 the scale is not shrunk further. `clearFit(root, box)` takes all of it off (a new
 *                 fitting starts clean, so the box's own size is measured without a scrollbar of
 *                 the last one; also when the fit stops). `markFloor(root, atFloor)` sets or takes off
 *                 `data-sk-fit-floor`; `clearFit` takes it off too, so no fitting measures a screen with
 *                 the last one's mark, and a game's rule on it never reaches a tried scale (v0.64.4).
 *                 `stepLeast(root, given)` gives way the least heights of lists (./leastRows) to their
 *                 first row and back (v0.66.2). `clearFit` also shows the parts the last
 *                 fitting dropped again (./fitGiveWay, v0.66.11). A screen that is over at its floor also gives the
 *                 scrollers inside its box the strip and the sign (./fitInner, v0.66.11).
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */
import { showAgain } from './fitGiveWay.js';
import { markInner } from './fitInner.js';
import { watchMore } from './scrollMore.js';

// What a scrolling box holds on to: what to put back when it stops scrolling.
const held = new WeakMap<HTMLElement, () => void>();

// The root's mark while the screen is fitted down to its floor (since v0.64.2): a game's list gives way
// by whole rows there, by this mark and not by a rule on a scale number the next floor would make wrong.
const AT_FLOOR = 'data-sk-fit-floor';

export function markFloor(root: HTMLElement, atFloor: boolean): void {
  if (root.hasAttribute(AT_FLOOR) !== atFloor) root.toggleAttribute(AT_FLOOR, atFloor);
}

// Whether the last fitting left the screen over at its floor: the lists gave way to their first row and the root
// scrolls (./fit looks once more then, v0.67.0).
export const floorOver = (root: HTMLElement): boolean =>
  root.hasAttribute(AT_FLOOR) && root.dataset['skFit'] === 'scroll';

// A list's least height in rows (./leastRows), and its first row only, which it gives way to on a screen
// that is over at its floor. Marked on the part while it does, so ./leastRows keeps it there.
// What the fit sends a part with a least height before it reads it at a scale (./leastRows).
export const LEAST_ASK = 'sk-least';
export const LEAST = 'data-sk-least';
export const LEAST_FIRST = 'data-sk-least-first';
export const GIVEN = 'data-sk-least-given';

export function stepLeast(root: HTMLElement, given: boolean): void {
  for (const part of [root, ...root.querySelectorAll<HTMLElement>(`[${LEAST_FIRST}]`)]) {
    const px = part.getAttribute(given ? LEAST_FIRST : LEAST);
    if (px === null || part.hasAttribute(GIVEN) === given) continue;
    part.toggleAttribute(GIVEN, given);
    part.style.minHeight = `${px}px`;
  }
}

// Everything a fitting says about the screen, off.
export function clearFit(root: HTMLElement, box: HTMLElement): void {
  showAgain(root);
  markFloor(root, false);
  stepLeast(root, false);
  unmarkScroll(root, box);
}

// What `markFit` set, off: the floor's mark stays.
function unmarkScroll(root: HTMLElement, box: HTMLElement): void {
  held.get(box)?.();
  held.delete(box);
  delete root.dataset['skFit'];
  delete box.dataset['skFit'];
}

export function markFit(root: HTMLElement, box: HTMLElement, scrolls: boolean): void {
  unmarkScroll(root, box);
  const state = scrolls ? 'scroll' : 'fit';
  root.dataset['skFit'] = state;
  if (!scrolls) return;
  box.dataset['skFit'] = state;
  const own = box.classList.contains('sk-scroll-box');
  box.classList.add('sk-scroll-box');
  // A box that is a scroll box of a game's already has its own watcher. The fit marks from inside a size
  // observer's delivery, and the watcher's first mark gives the box its strip (a size change): started a frame
  // later it is outside that delivery, so the browser has no "loop completed" notice to give (K170, G3).
  let stop = (): void => undefined;
  const frame = own
    ? 0
    : requestAnimationFrame(() => {
        stop = watchMore(box);
      });
  // The scrollers a game laid inside the box take the overflow themselves (./fitInner, v0.66.11).
  const putBack = markInner(box);
  held.set(box, () => {
    putBack();
    cancelAnimationFrame(frame);
    stop();
    if (!own) box.classList.remove('sk-scroll-box');
  });
}
