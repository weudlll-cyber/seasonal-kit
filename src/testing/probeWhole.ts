/**
 * @file   src/testing/probeWhole.ts
 * @brief  How many of a selector's elements the reader sees whole (`wholeCount`).
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 `wholeItems` (since v0.38.0) counts how many of a selector's elements are wholly in
 *                 sight, in the window and in every box around them, and (since v0.40.0) covered by
 *                 nothing: no part painted over a corner or the middle, and no sticky `::before` or
 *                 `::after` of a scrolling box over them (the kit's own "More below", a
 *                 `.sk-scroll-box`'s `::after`, is none, since v0.47.0). A part that takes no pointer
 *                 (`pointer-events: none`) covers like any other (since v0.41.0): it takes one while
 *                 the count is made (`takeAllPointers`). With `leading` (since v0.41.0) the answer is
 *                 how many of the first items are whole, up to the first that is not.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase (types)
 * Source:         ./probeRules, moved here unchanged (v0.64.0).
 */
import type { Base, Rect } from './probeBase.js';

// What a scrolling box's sticky ::before or ::after takes of its visible area: a strip at the
// box's top or bottom, over whatever scrolls there. Null where there is none.
function stickyStrip(b: Base, box: Element, pseudo: string): Rect | null {
  const style = getComputedStyle(box, pseudo);
  const none = ['', 'none', 'normal'].includes(style.content) || style.display === 'none';
  if (none || style.visibility === 'hidden' || style.position !== 'sticky') return null;
  const px = (value: string): number => Number.parseFloat(value) || 0;
  const high =
    px(style.height) +
    (style.boxSizing === 'border-box'
      ? 0
      : px(style.paddingTop) +
        px(style.paddingBottom) +
        px(style.borderTopWidth) +
        px(style.borderBottomWidth));
  const outer = box.getBoundingClientRect();
  const top = outer.top + box.clientTop;
  const atBottom = style.bottom !== 'auto';
  const from = atBottom ? top + box.clientHeight - px(style.bottom) - high : top + px(style.top);
  const strip = { top: from, bottom: from + high, left: outer.left, right: outer.right };
  return b.isEmpty(strip) ? null : strip;
}

// True where a sticky sign of a scrolling box around the element lies over part of it. A
// `.sk-scroll-box`'s `::after` is not asked: that is the kit's own "More below"
// (../../css/scroll-box.css), which lies in the box's bottom border and over no row. A game's own
// sign, and any `::before`, still is one.
function underSign(b: Base, el: Element, seen: Rect): boolean {
  for (let a = el.parentElement; a !== null && a !== document.body; a = a.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(a).overflowY)) continue;
    const kit = a.classList.contains('sk-scroll-box');
    const strips = [stickyStrip(b, a, '::before'), kit ? null : stickyStrip(b, a, '::after')];
    if (strips.some((strip) => strip !== null && b.crosses(seen, strip))) return true;
  }
  return false;
}

// True where another part is painted over a corner or the middle of the element.
function paintedOver(el: Element, box: Rect): boolean {
  const [left, right] = [box.left + 1, box.right - 1];
  const [top, bottom] = [box.top + 1, box.bottom - 1];
  const points = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
    [(left + right) / 2, (top + bottom) / 2],
  ] as const;
  return points.some(([x, y]) => {
    const hit = document.elementFromPoint(x, y);
    // The element itself, what it holds, and what holds it (a rounded corner) cover nothing.
    return hit !== null && !el.contains(hit) && !hit.contains(el);
  });
}

// A hit test passes through a part that takes no pointer, which covers all the same. Each such
// part the reader can see (not faded out or hidden) takes one until the returned call puts it back (set on the element itself, which a page's
// content security policy allows).
function takeAllPointers(b: Base): () => void {
  const changed = [...document.querySelectorAll<HTMLElement>('body *')]
    .filter((el) => getComputedStyle(el).pointerEvents === 'none' && b.shown(el))
    .map((el) => {
      const name = 'pointer-events';
      const own = [el.style.getPropertyValue(name), el.style.getPropertyPriority(name)] as const;
      return { el, own };
    });
  for (const { el } of changed) el.style.setProperty('pointer-events', 'auto', 'important');
  return () => {
    // An empty value takes the property off again.
    for (const { el, own } of changed) el.style.setProperty('pointer-events', ...own);
  };
}

// Whether the reader sees an element whole: nothing of it past the window or a box, and nothing
// painted over it.
function isWhole(b: Base, el: Element): boolean {
  const box = el.getBoundingClientRect();
  const seen = b.meet(b.seenBox(el), b.windowBox());
  const inside =
    seen.right - seen.left >= box.width - 1 && seen.bottom - seen.top >= box.height - 1;
  return inside && !underSign(b, el, seen) && !paintedOver(el, seen);
}

// How many of a selector's shown elements are whole; with `leading`, how many before the first
// that is not.
function wholeItems(b: Base, selector: string, leading = false): number {
  const items = [...document.querySelectorAll(selector)].filter((el) => b.shown(el));
  const back = takeAllPointers(b);
  const whole = items.map((el) => isWhole(b, el));
  back();
  if (!leading) return whole.filter(Boolean).length;
  const first = whole.indexOf(false);
  return first < 0 ? whole.length : first;
}

// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const WHOLE = {
  stickyStrip,
  underSign,
  paintedOver,
  takeAllPointers,
  isWhole,
  wholeItems,
};
export type Whole = typeof WHOLE;
