/**
 * @file   src/fitScroll.ts
 * @brief  What a fitted screen says about itself after its fit: `data-sk-fit="fit"` or, as the last
 *         resort, `data-sk-fit="scroll"`, and how a list is read while it is fitted (prototype "simple fit").
 *
 * Responsibility: `markFit(root, box, scrolls)` marks the fitted root `fit` where its content fits the box,
 *                 `scroll` where even the scale floor leaves it over: then the box scrolls as a whole
 *                 (../css/fit.css, `overflow-y: auto`) and carries the same mark. The class `sk-scroll-box` is not
 *                 put on it: that class means a list, and the scroller of a whole screen is no list.
 *                 `clearFit(root, box)` takes every mark off (a new fitting starts clean). `markFloor` sets
 *                 `data-sk-fit-floor` while the scale stands at its floor. `reading(root, how)` puts the lists of
 *                 the screen in the state a measure needs: `whole` (every list as high as its rows, so what is
 *                 judged is the screen's content) or `least` (every list as low as its least rows, so what is
 *                 left over is what must scroll); `null` takes it off again (../css/fit.css). `trackScroll(box)`
 *                 notes where a watched box is scrolled (`scrollOf`), so a fitting does not lay the screen out again
 *                 just to read it.
 * Used by:        ./fit, ./fitSettle, ./fitMeasure, ./leastRows
 * Source:         new in the kit (owner decision of 2026-12-24, prototype).
 */

export const READING = 'data-sk-reading';

// Where the boxes under watch are scrolled, kept by their scroll events: a read of `scrollTop` after a style change
// lays the screen out again (400 tiles: ten milliseconds), a noted value costs nothing. `uses` counts the watchers of a box.
const scrolled = new Map<Element, { uses: number; at: number }>();

// Notes where `box` is scrolled until the returned stop; any number of watchers may share a box.
export function trackScroll(box: HTMLElement): () => void {
  const entry = scrolled.get(box) ?? { uses: 0, at: box.scrollTop };
  entry.uses += 1;
  scrolled.set(box, entry);
  const note = (): void => {
    entry.at = box.scrollTop;
  };
  box.addEventListener('scroll', note, { passive: true });
  return () => {
    box.removeEventListener('scroll', note);
    entry.uses -= 1;
    if (entry.uses === 0) scrolled.delete(box);
  };
}

// Where a box is scrolled: the noted place of a box under watch, else read.
export const scrollOf = (box: HTMLElement): number => scrolled.get(box)?.at ?? box.scrollTop;

// The root's mark while a fitting runs: no transition runs inside the root then (../css/fit.css, K286).
const FITTING = 'data-sk-fitting';

// Puts a fitting's mark on the root, or takes it off. Off, the style is read once first, so every size that follows the
// scale has reached its value while no transition was allowed: a transition that starts only when the mark goes would
// carry the screen from the old size to the new one after the fitting judged it.
export function fitting(root: HTMLElement, on: boolean): void {
  if (on) {
    root.setAttribute(FITTING, '');
    return;
  }
  void root.getBoundingClientRect();
  root.removeAttribute(FITTING);
}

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
}
