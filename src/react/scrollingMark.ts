/**
 * @file   src/react/scrollingMark.ts
 * @brief  "Being scrolled": a short-lived mark on a scrolling box, for the scrollbar that shows only
 *         when needed (v0.53.0, K141).
 *
 * Responsibility: `markScrolling(box)` sets `data-sk-scrolling="true"` on the box and takes it off
 *                 `SCROLLING_MS` (700 ms) after the box's last scroll event, so
 *                 ../../css/scrollbars.css shows the thin scrollbar while the box moves and
 *                 hides it again when it rests (a wheel or a touch pad that scrolls without the
 *                 pointer over the box). `clearScrolling(box)` takes the mark and its timer off at
 *                 once (the box or the hook goes). The scroll observers that already exist call it
 *                 from their own scroll listener: ./useScrollHint (a `ScrollBox`) and
 *                 ./useScrollTabStop (the result's reveal and placings boxes and a game's own).
 * Used with:      the browser's timers
 * Source:         new in the kit (K141).
 */

// How long after the last scroll event a box still counts as being scrolled (ms).
export const SCROLLING_MS = 700;

const timers = new WeakMap<HTMLElement, number>();

export function clearScrolling(box: HTMLElement): void {
  window.clearTimeout(timers.get(box));
  timers.delete(box);
  delete box.dataset['skScrolling'];
}

export function markScrolling(box: HTMLElement): void {
  window.clearTimeout(timers.get(box));
  box.dataset['skScrolling'] = 'true';
  timers.set(
    box,
    window.setTimeout(() => {
      clearScrolling(box);
    }, SCROLLING_MS),
  );
}
