/**
 * @file   src/wholeRowsWatch.ts
 * @brief  What calls for another whole-rows pass on a box: a scroll coming to rest, its size, content
 *         and strip.
 *
 * Responsibility: `watchRest` and `watchChanges` only listen; ./wholeRows decides and writes.
 * Depends on:     nothing
 * Used by:        ./wholeRows
 * Source:         moved out of ./wholeRows (v0.64.4).
 */

// Where the browser has no `scrollend`, a scroll has ended when it is this long quiet.
const REST_MS = 150;

// Calls `rest` when a scroll has come to rest; the returned function stops listening.
export function watchRest(box: HTMLElement, rest: () => void): () => void {
  if ('onscrollend' in box) {
    box.addEventListener('scrollend', rest, { passive: true });
    return () => {
      box.removeEventListener('scrollend', rest);
    };
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const moved = (): void => {
    clearTimeout(timer);
    timer = setTimeout(rest, REST_MS);
  };
  (box as HTMLElement).addEventListener('scroll', moved, { passive: true });
  return () => {
    clearTimeout(timer);
    (box as HTMLElement).removeEventListener('scroll', moved);
  };
}

export interface Passes {
  left: () => number;
  soon: () => void;
  now: () => void;
  hold: () => void;
}

// The size, the content and the strip of `box`: `soon` for a pass in the next frame, `now` for one in
// the same step, `hold` to cover cut rows without resizing. `left` is the height the last pass gave
// the box. The returned function stops.
export function watchChanges(box: HTMLElement, calls: Passes): () => void {
  const { left, soon, now, hold } = calls;
  // Never lower the box inside the observer's delivery (the browser's "ResizeObserver loop"
  // notice). Rows re-set by what came (a web font that swapped in) are covered by the strip there,
  // before the paint.
  const size = new ResizeObserver((reported) => {
    const own = reported.length > 0 && reported.every((entry) => entry.target === box);
    if (own && box.offsetHeight === left()) return;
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
    soon();
  });
  content.observe(box, { childList: true, subtree: true, characterData: true });
  // The strip comes or goes: cut in the same step, not a frame later with half a line in between
  // (since v0.64.0). The mark is never written inside a size observer's delivery (./scrollMore).
  const marks = new MutationObserver((records) => {
    if (records.some((r) => r.oldValue !== box.getAttribute('data-sk-scrolls'))) now();
  });
  marks.observe(box, { attributeFilter: ['data-sk-scrolls'], attributeOldValue: true });
  return () => {
    size.disconnect();
    content.disconnect();
    marks.disconnect();
  };
}
