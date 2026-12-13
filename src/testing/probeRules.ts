/**
 * @file   src/testing/probeRules.ts
 * @brief  The probe's rules: boxes past the window, cut text, overlapping controls.
 *
 * Responsibility: in-page functions ./probe runs, each given ./probeBase's helpers (`b`):
 *                 - `wideBoxes`: the outermost boxes reaching past the window's sides outside any
 *                   scrolling box; `edgeBoxes` (since v0.36.0) the same past the top of the page,
 *                   and past the bottom where nothing scrolls to it (a page that does not
 *                   scroll, or a fixed box);
 *                 - `isCut`: text a hard clip hides, but for the kit's own intended ellipses,
 *                   listed in `kitEllipses` (since v0.36.0), whose insides the two rules above leave
 *                   out as well (since v0.39.0), and, since v0.60.6, text that ends in an ellipsis on
 *                   purpose (`endsInEllipsis`: the clipping box around it has `text-overflow: ellipsis`);
 *                 - `overlaps` (since v0.36.0): a control in the page's flow lying over, or
 *                   under, a part beside it or beside one of its boxes. Boxes placed out of the
 *                   flow (menus, sheets, badges) are meant to lie over others and are left out,
 *                   and since v0.39.0 so is what a game declares (a grid item in a free cell, a
 *                   sheet laid over a grid);
 *                 - `wholeItems` (since v0.38.0): how many of a selector's elements are wholly in
 *                   sight, in the window and in every box around them, and (since v0.40.0)
 *                   covered by nothing: no part painted over a corner or the middle, and no
 *                   sticky `::before` or `::after` of a scrolling box over them (the kit's own "More
 *                   below", a `.sk-scroll-box`'s `::after`, is none, since v0.47.0). A part that
 *                   takes no pointer (`pointer-events: none`) covers like any other (since
 *                   v0.41.0): it takes one while the count is made (`takeAllPointers`). With
 *                   `leading` (since v0.41.0) the answer is how many of the first items are
 *                   whole, up to the first that is not.
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase
 * Source:         `wideBoxes` and `isCut` moved from ./probe.ts (v0.36.0); the rest new in the
 *                 kit (findings of Mini Games, Cases and Bingo at v0.34.0). The small controls are
 *                 ./probeTargets since v0.39.0.
 */
import type { Base, Rect, Steps } from './probeBase.js';

export interface Meant {
  readonly control: string; // two selectors of an intended overlap (./probe has the decision too)
  readonly over: string;
}

// The kit's own ellipses, meant to hide the end of a line: the chat bar's newest message.
function kitEllipses(): string {
  return '.sk-chat-bar-newest';
}

// True where the text ends in an ellipsis on purpose (since v0.60.6): the nearest box around it (or it
// itself) that clips with `overflow: hidden` or `clip` has `text-overflow: ellipsis`. The game chose to
// show the end of the line as dots, which is no cut; a text cut by a clip without one still is.
function endsInEllipsis(el: Element): boolean {
  for (let a: Element | null = el; a !== null && a !== document.body; a = a.parentElement) {
    const style = getComputedStyle(a);
    if (/hidden|clip/.test(`${style.overflowX} ${style.overflowY}`)) {
      return style.textOverflow === 'ellipsis';
    }
  }
  return false;
}

// True when a hard clip takes more than a pixel and a half off a text box that a scroll shows.
function isCut(b: Base, el: Element, boxes: Rect[]): boolean {
  if (el.closest(kitEllipses()) !== null || endsInEllipsis(el)) return false;
  const { scroll, hard } = b.clipsOf(el);
  return boxes.some((box) => {
    const seen = b.meet(box, scroll);
    if (seen.right - seen.left < 1 || seen.bottom - seen.top < 1) return false;
    const left = b.meet(seen, hard);
    const lostX = seen.right - seen.left - Math.max(0, left.right - left.left);
    const lostY = seen.bottom - seen.top - Math.max(0, left.bottom - left.top);
    return lostX > 1.5 || lostY > 1.5;
  });
}

// Every element whose own text a hard clip cuts.
function* cutText(b: Base): Steps<string[]> {
  const found: string[] = [];
  for (const el of document.body.querySelectorAll('*')) {
    yield;
    // Its own text first: most elements have none, and `shown` walks up the tree.
    const boxes = b.textBoxes(el);
    if (boxes.length > 0 && b.shown(el) && isCut(b, el, boxes)) {
      found.push(b.marked(el, b.nameOf(el)));
    }
  }
  return found;
}

// The outermost of the boxes that `past` names, each with where it reaches.
function* outermost(b: Base, past: (el: Element, r: DOMRect) => string | null): Steps<string[]> {
  const marked = new Set<Element>();
  const out: string[] = [];
  for (const el of document.body.querySelectorAll('*')) {
    yield;
    // What runs on inside one of the kit's ellipses is hidden by it: only the ellipsis box
    // itself can lie outside.
    if (el.parentElement !== null && el.parentElement.closest(kitEllipses()) !== null) continue;
    const r = el.getBoundingClientRect();
    // Where it reaches first: most boxes reach nowhere, and `shown` walks up the tree.
    const where = r.width < 1 ? null : past(el, r);
    if (where === null || !b.shown(el)) continue;
    if (el.parentElement !== null && marked.has(el.parentElement)) {
      marked.add(el);
    } else if (!b.clipsOf(el).scrolls) {
      marked.add(el);
      out.push(b.marked(el, `${b.nameOf(el)} ${where}`));
    }
  }
  return out;
}

function wideBoxes(b: Base, width: number): Steps<string[]> {
  return outermost(b, (_el, r) =>
    r.right <= width + 1 && r.left >= -1
      ? null
      : `${String(Math.round(r.left))}..${String(Math.round(r.right))}`,
  );
}

// A box lying across the top or the bottom edge; one wholly outside is put away on purpose.
function edgeBoxes(b: Base, height: number): Steps<string[]> {
  const page = document.scrollingElement ?? document.documentElement;
  const still = page.scrollHeight <= height + 1;
  return outermost(b, (el, r) => {
    const fixed = getComputedStyle(el).position === 'fixed';
    const top = r.top + (fixed ? 0 : page.scrollTop);
    const above = top < -1 && top + r.height > 1;
    const below = (still || fixed) && r.bottom > height + 1 && r.top < height - 1;
    return above || below
      ? `y ${String(Math.round(r.top))}..${String(Math.round(r.bottom))}`
      : null;
  });
}

function inFlow(el: Element): boolean {
  return ['', 'static', 'relative'].includes(getComputedStyle(el).position);
}

// More than two pixels in both directions in common: fractions and borders touching are none.
function crosses(b: Base, one: Rect, two: Rect): boolean {
  const both = b.meet(one, two);
  return both.right - both.left > 2 && both.bottom - both.top > 2;
}

// An overlap a game's owner decided on: the control (or a box around it) over that part.
function isMeant(meant: readonly Meant[], control: Element, other: Element): boolean {
  return meant.some((m) => control.closest(m.control) !== null && other.closest(m.over) !== null);
}

// The part beside the control, or beside a box around it, that lies in the same place, those a
// game declared apart.
function overlapOf(b: Base, control: Element, meant: readonly Meant[]): Element | null {
  const mine = b.seenBox(control);
  let node: Element = control;
  while (node !== document.body && node.parentElement !== null && inFlow(node)) {
    const found = [...node.parentElement.children].find(
      (other) =>
        other !== node &&
        // Its whole box first, which holds what is seen of it: most lie apart.
        crosses(b, mine, other.getBoundingClientRect()) &&
        b.shown(other) &&
        inFlow(other) &&
        getComputedStyle(other).display !== 'inline' &&
        crosses(b, mine, b.seenBox(other)) &&
        !isMeant(meant, control, other),
    );
    if (found !== undefined) return found;
    node = node.parentElement;
  }
  return null;
}

function* overlaps(b: Base, meant: readonly Meant[]): Steps<string[]> {
  const found: string[] = [];
  for (const control of b.controls()) {
    yield;
    if (!b.shown(control) || b.inText(control)) continue;
    const other = overlapOf(b, control, meant);
    if (other !== null) {
      found.push(b.marked(control, `${b.nameOf(control)} over ${b.nameOf(other)}`));
    }
  }
  return found;
}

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

// True where a sticky sign of a scrolling box around the element lies over part of it. The kit's
// own "More below" (a `.sk-scroll-box`'s `::after`, ../../css/scroll-box.css) is no cover: it is
// a band that covers no text or mark by decision (K135), so a row under it still counts and the
// probe reports nothing for it. A game's own sign, and any `::before`, still is one.
function underSign(b: Base, el: Element, seen: Rect): boolean {
  for (let a = el.parentElement; a !== null && a !== document.body; a = a.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(a).overflowY)) continue;
    const kit = a.classList.contains('sk-scroll-box');
    const strips = [stickyStrip(b, a, '::before'), kit ? null : stickyStrip(b, a, '::after')];
    if (strips.some((strip) => strip !== null && crosses(b, seen, strip))) return true;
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

// The rules as one object, in the order the page defines them.
export const RULES = {
  kitEllipses,
  endsInEllipsis,
  isCut,
  cutText,
  outermost,
  wideBoxes,
  edgeBoxes,
  inFlow,
  crosses,
  isMeant,
  overlapOf,
  overlaps,
  stickyStrip,
  underSign,
  paintedOver,
  takeAllPointers,
  isWhole,
  wholeItems,
};
export type Rules = typeof RULES;
