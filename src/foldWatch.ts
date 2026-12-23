/**
 * @file   src/foldWatch.ts
 * @brief  What calls for another heading-fold pass on a box: its size, content and strip, and what tells the
 *         box a user is scrolling it.
 *
 * Responsibility: `watchUser` and `watchChanges` only listen; ./foldHeadings decides and writes. A scroll
 *                 calls for no pass (v0.66.8, owner decision of 2026-12-21): a list the user scrolls stays
 *                 where the user leaves it, so the box hears the user (a wheel, a touch that moves, a key
 *                 that scrolls, the scrollbar taken hold of) and from then on only its own size and its
 *                 strip lay it out anew; what its rows or their sizes do (a pinned copy coming and going
 *                 with the scroll) is no reason to cut it again.
 * Depends on:     nothing
 * Used by:        ./foldHeadings
 * Source:         moved out of ./wholeRows (v0.64.4; that module is gone since v0.67.0, the fold is all that is left); `watchRest` (a pass when a scroll came to rest) is gone
 *                 since v0.66.8.
 */

// The keys that scroll a box.
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

// Whether a press is on the box's own vertical scrollbar (the box itself is the target, to the right of
// its padding box).
function onScrollbar(box: HTMLElement, event: PointerEvent): boolean {
  if (event.target !== box) return false;
  return event.clientX >= box.getBoundingClientRect().left + box.clientLeft + box.clientWidth;
}

// Calls `used` when a user scrolls the box; the returned function stops listening.
export function watchUser(box: HTMLElement, used: () => void): () => void {
  const key = (event: KeyboardEvent): void => {
    if (SCROLL_KEYS.has(event.key)) used();
  };
  const press = (event: PointerEvent): void => {
    if (onScrollbar(box, event)) used();
  };
  const own = { passive: true } as const;
  box.addEventListener('wheel', used, own);
  box.addEventListener('touchmove', used, own);
  box.addEventListener('keydown', key);
  box.addEventListener('pointerdown', press, own);
  return () => {
    box.removeEventListener('wheel', used);
    box.removeEventListener('touchmove', used);
    box.removeEventListener('keydown', key);
    box.removeEventListener('pointerdown', press);
  };
}

export interface Passes {
  // The height the last pass gave the box.
  left: () => number;
  // A user has scrolled the box since it was laid out: what its rows do calls for nothing.
  frozen: () => boolean;
  // The box was laid out anew (its own size, its strip): frozen no more.
  thaw: () => void;
  // A pass in the next frame, one in the same step, and a cover for the rows a cut will take away.
  soon: () => void;
  now: () => void;
  hold: () => void;
}

// The size, the content and the strip of `box`. The returned function stops.
export function watchChanges(box: HTMLElement, calls: Passes): () => void {
  const { left, frozen, thaw, soon, now, hold } = calls;
  // Never lower the box inside the observer's delivery (the browser's "ResizeObserver loop"
  // notice). Rows re-set by what came (a web font that swapped in) are covered by the strip there,
  // before the paint.
  const size = new ResizeObserver((reported) => {
    const own = reported.length > 0 && reported.every((entry) => entry.target === box);
    if (own && box.offsetHeight === left()) return;
    if (reported.some((entry) => entry.target === box)) thaw();
    if (frozen()) return;
    hold();
    soon();
  });
  const observe = (): void => {
    // The box's outer size: a cut lowers it once, and the pass that hears of it cuts the same.
    size.observe(box, { box: 'border-box' });
    for (const child of box.children) size.observe(child);
  };
  observe();
  const content = new MutationObserver(() => {
    observe();
    if (!frozen()) soon();
  });
  content.observe(box, { childList: true, subtree: true, characterData: true });
  // The strip comes or goes: cut in the same step, not a frame later with half a line in between
  // (since v0.64.0). The mark is never written inside a size observer's delivery (./scrollMore).
  const marks = new MutationObserver((records) => {
    // By what it was before the batch and is after it: a mark written `false` and `true` again in one
    // step (the floor coming at the end of a list) is no change, and no layout.
    if (records[0]?.oldValue === box.getAttribute('data-sk-scrolls')) return;
    thaw();
    now();
  });
  marks.observe(box, { attributeFilter: ['data-sk-scrolls'], attributeOldValue: true });
  return () => {
    size.disconnect();
    content.disconnect();
    marks.disconnect();
  };
}
