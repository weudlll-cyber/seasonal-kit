/**
 * @file   src/sightWatch.ts
 * @brief  What to look at again, and when, for a part that depends on the height in sight (v0.66.4).
 *
 * Responsibility: `sightOf(main)` is the height seen at once: the docked screen's content box, never more than
 *                 the window shows (a browser bar and a keyboard taken off, a pinch zoom's factor taken
 *                 back), or the window's alone where nothing is docked. `watchSight(el, look)` calls `look`
 *                 at once and again, in the next frame and never inside an observer's delivery, after a new
 *                 size of the element or of its docked content box, a window or visual-viewport resize and
 *                 each fitting (./refit). One place for what ./drawingBox and ./pinFit both watch.
 * Used by:        ./drawingBox, ./pinFit
 * Source:         new in the kit; it was the second half of ./drawingBox (v0.66.1).
 */
import { afterFit } from './refit.js';

// A pinch zoom shows less without changing what there is room for, so its factor is taken back.
export function sightOf(main: Element | null): number {
  const view = window.visualViewport;
  const seen = view ? view.height * view.scale : window.innerHeight;
  return Math.round(main === null ? seen : Math.min(main.clientHeight, seen));
}

export function watchSight(el: HTMLElement, look: (main: Element | null) => void): () => void {
  const main = el.closest('.sk-docked-main');
  let frame = 0;
  const now = (): void => {
    look(main);
  };
  const soon = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(now);
  };
  // Browsers only; a test's DOM may have no ResizeObserver.
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
  sizes?.observe(el);
  // A height alone can change what is in sight and nothing of the element (a browser bar, the dock).
  if (main !== null) sizes?.observe(main);
  window.visualViewport?.addEventListener('resize', soon);
  window.addEventListener('resize', soon);
  const unfit = afterFit(el, now);
  now();
  return () => {
    cancelAnimationFrame(frame);
    sizes?.disconnect();
    window.visualViewport?.removeEventListener('resize', soon);
    window.removeEventListener('resize', soon);
    unfit();
  };
}
