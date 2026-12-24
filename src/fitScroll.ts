/**
 * @file   src/fitScroll.ts
 * @brief  What a fitted screen says about itself after its fit: `data-sk-fit="fit"` or, as the last
 *         resort, `data-sk-fit="scroll"`, and how a list is read while it is fitted (prototype "simple fit").
 *
 * Responsibility: `markFit(root, box, scrolls)` marks the fitted root `fit` where its content fits the box,
 *                 `scroll` where even the scale floor leaves it over: then the box scrolls as a whole
 *                 (../css/fit.css, `overflow-y: auto`) and carries the same mark and the class `sk-scroll-box`.
 *                 `clearFit(root, box)` takes every mark off (a new fitting starts clean). `markFloor` sets
 *                 `data-sk-fit-floor` while the scale stands at its floor. `reading(root, how)` puts the lists of
 *                 the screen in the state a measure needs: `whole` (every list as high as its rows, so what is
 *                 judged is the screen's content) or `least` (every list as low as its least rows, so what is
 *                 left over is what must scroll); `null` takes it off again (../css/fit.css).
 * Used by:        ./fitSettle, ./fitMeasure, ./leastRows
 * Source:         new in the kit (owner decision of 2026-12-24, prototype).
 */

// What the fit sends a part with a least height before it reads it at a scale (./leastRows).
export const LEAST_ASK = 'sk-least';
export const LEAST = 'data-sk-least';

const READING = 'data-sk-reading';

// What a fitted box holds on to: what to put back when it stops scrolling.
const held = new WeakMap<HTMLElement, () => void>();

// The root's mark while the screen is fitted down to its floor.
const AT_FLOOR = 'data-sk-fit-floor';

export function markFloor(root: HTMLElement, atFloor: boolean): void {
  if (root.hasAttribute(AT_FLOOR) !== atFloor) root.toggleAttribute(AT_FLOOR, atFloor);
}

export function reading(root: HTMLElement, how: 'whole' | 'least' | null): void {
  if (how === null) root.removeAttribute(READING);
  else root.setAttribute(READING, how);
}

// What `markFit` set, off.
function unmarkScroll(root: HTMLElement, box: HTMLElement): void {
  held.get(box)?.();
  held.delete(box);
  delete root.dataset['skFit'];
  delete box.dataset['skFit'];
}

// Everything a fitting says about the screen, off.
export function clearFit(root: HTMLElement, box: HTMLElement): void {
  markFloor(root, false);
  reading(root, null);
  unmarkScroll(root, box);
}

export function markFit(root: HTMLElement, box: HTMLElement, scrolls: boolean): void {
  unmarkScroll(root, box);
  root.dataset['skFit'] = scrolls ? 'scroll' : 'fit';
  if (!scrolls) return;
  box.dataset['skFit'] = 'scroll';
  const own = box.classList.contains('sk-scroll-box');
  box.classList.add('sk-scroll-box');
  held.set(box, () => {
    if (!own) box.classList.remove('sk-scroll-box');
  });
}
