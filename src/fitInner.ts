/**
 * @file   src/fitInner.ts
 * @brief  The scrollers inside a screen that is still over at its floor get the kit's strip and sign (v0.66.11, K207).
 *
 * Responsibility: `markInner(box)` makes every element inside the fit's box that scrolls on its own (`overflow-y`
 *                 auto or scroll, with more content than height) a kit scroll box (`sk-scroll-box`, watched by
 *                 ./scrollMore) and returns what puts it all back. A screen that is over at its floor scrolls, with
 *                 "More below" where its content goes on (K168); but a game's own scroller between the parts and the
 *                 box (Mini Games' `.round-result`, `overflow: auto`) takes that overflow itself: the box has no
 *                 more content than room, so it showed no sign, and the last panel stood cut flat at the scroller's
 *                 edge with nothing to say the rest was below (seasonal-target-result at 1280 x 630, 0.60: the
 *                 standings panel 17.6 px past the edge). The overflow is the scroller's, so the strip and the sign
 *                 are too, and its end shows the last panel's bottom edge. A scroller that is a kit scroll box
 *                 already keeps its own watcher. Only asked of a screen over at its floor.
 * Depends on:     ./scrollMore, ./fitParts
 * Used by:        ./fitScroll
 * Source:         new in the kit (owner decision of 2026-12-22, K207; found in Mini Games' seasonal-target-result).
 */
import { HIDDEN_OVER_PX } from './fitParts.js';
import { watchMore } from './scrollMore.js';

// Whether an element scrolls on its own and has content past its edge.
const scrollsInside = (el: HTMLElement): boolean =>
  /auto|scroll/.test(getComputedStyle(el).overflowY) &&
  el.scrollHeight - el.clientHeight > HIDDEN_OVER_PX;

export function markInner(box: HTMLElement): () => void {
  const inner = [...box.querySelectorAll<HTMLElement>('*')].filter(
    (el) => !el.classList.contains('sk-scroll-box') && scrollsInside(el),
  );
  for (const el of inner) el.classList.add('sk-scroll-box');
  // Started a frame later, outside the size observer's delivery that marks the fit (as ./fitScroll does for the box).
  const stops: Array<() => void> = [];
  const frame = requestAnimationFrame(() => {
    for (const el of inner) stops.push(watchMore(el));
  });
  return () => {
    cancelAnimationFrame(frame);
    for (const stop of stops) stop();
    for (const el of inner) el.classList.remove('sk-scroll-box');
  };
}
