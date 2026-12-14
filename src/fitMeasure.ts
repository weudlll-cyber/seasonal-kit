/**
 * @file   src/fitMeasure.ts
 * @brief  What a fitted screen's fixed parts take of the box they must fit, on both axes (K158).
 *
 * Responsibility: `measure(root, box)` names the screen's fixed parts (`[data-sk-fit-fixed]`, else
 *                 all its children; text only for screen readers is no part and hides nothing,
 *                 since v0.42.0) and says how far they reach in the box's content and how much room
 *                 the box has: the height (what a clipping box inside a part has hidden counts) and,
 *                 since v0.58.0, the width (a card wider than a phone window at a 32 px root font
 *                 must shrink to it). The tighter axis, the larger share of its room used, is the
 *                 one returned, so one number decides; an axis with no room (a box with no width,
 *                 as in a test's DOM) is left out. A part that scrolls on the horizontal axis by
 *                 design (`overflow-x` other than visible) counts by its own box, not by its content.
 *                 Since v0.60.0 the root's own padding and border after its last part count too, where
 *                 the root is not the box (content is never one pixel over the box, K168).
 *                 Since v0.60.2 a part that reaches the box's bottom edge (from the pixel kept back
 *                 to half a pixel past it) may only be stretched to it, as a grid or flex is that
 *                 takes the height the docked strip leaves (K127): such a part is as high as the
 *                 box whatever the scale, so it would never fit. It is measured at its natural
 *                 height instead (its stretch, height and flex turned off for the measure, then put
 *                 back): what counts is content that does not fit. A part past the edge is over
 *                 as it is.
 *                 Since v0.63.0 (BACKLOG 170) a part with nothing in it keeps its own height in that
 *                 measure, unless it is one in %: its height is no stretch, and `auto` would take it to
 *                 nothing and out of the measure.
 *                 Since v0.63.0 (BACKLOG 159): where a part reaches past the right edge of a root narrower
 *                 than the box, the root's width is the room, as it is for a root that is the box (Bingo's
 *                 standings column in the standalone game): a marked part by its box or its content, since
 *                 the mark says it must fit; of the unmarked children only content that spills, so a part
 *                 whose own box bleeds past the edge on purpose stays as it was.
 *                 Since v0.60.3 (K168): a box that scrolls by design inside a part (overflow auto or
 *                 scroll) counts by its own box, only what a clipping box (hidden, clip) holds is hidden
 *                 (Cases' opening card); a root that is not the box is counted at its natural height too, so
 *                 parts a grid of `auto` beside `1fr` squeezes over one another take their whole height; and
 *                 a root shorter than its content (a height of its own, below the box's) is its own box: its
 *                 room is its own height, as with `self`, so content past its edge is over (Bingo §28).
 *                 A box that is laid out with no height while content stands in it is `collapsed`: it takes
 *                 no room and decides, so nothing fits in it (Mini Games' scene object at 32 px).
 *                 Used by ./fitSettle `settle`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here
 *                 from ./fit in v0.58.0); the width is new (Bingo wish 2, 2026-12-09).
 */

import { stripShown } from './scrollMore.js';

// The pixel a fit keeps back for rounding (K168): a box's size is a whole number of CSS px where
// its layout is a fraction (a browser zoom, a display scale of 150 %), and so is the content's, so
// content fits a box when it is at least this much less than it (./fit `fitsIn`).
export const ROUNDING_PX = 1;

// What a clipping box may hide before it counts. scrollHeight is rounded to whole pixels and
// clientHeight down, so 1 px is rounding, not hidden content.
const HIDDEN_OVER_PX = 1;

// Whether a box is there for screen readers only, by the usual pattern (`.sk-visually-hidden`,
// ../css/shell.css): a box a pixel high and wide that clips, by its overflow or its `clip-path`.
// It hides its content on purpose. A larger box that is clipped away, an entrance about to wipe in,
// say, still takes its room.
function visuallyHidden(e: Element): boolean {
  if (e.clientWidth > 1 || e.clientHeight > 1) return false;
  const { overflowY, clipPath } = getComputedStyle(e);
  return overflowY !== 'visible' || clipPath.startsWith('inset(');
}

// Whether the element, or a box around it up to the part, is such a box.
function onPurpose(e: Element, part: Element): boolean {
  for (let a: Element | null = e; a !== null; a = a === part ? null : a.parentElement) {
    if (visuallyHidden(a)) return true;
  }
  return false;
}

// What a fixed part holds beyond its own box: the most any box in it (itself included) that
// clips has hidden, text for screen readers apart. A box that scrolls by design (overflow auto or
// scroll, with a limit of its own, a max-height in % say) counts by its own box: what is in it is
// reached by scrolling, so it is not hidden (since v0.60.3, K168).
function hidden(part: Element): number {
  let most = 0;
  for (const e of [part, ...part.querySelectorAll('*')]) {
    const over = e.scrollHeight - e.clientHeight;
    if (over <= HIDDEN_OVER_PX || !/hidden|clip/.test(getComputedStyle(e).overflowY)) continue;
    if (!onPurpose(e, part)) most = Math.max(most, over);
  }
  return most;
}

// How far a part reaches to the right: its own box, and what spills out of it visibly (a card
// wider than its parent). A part that scrolls sideways by design is its own box.
function reach(part: Element, right: number, left: number): number {
  if (getComputedStyle(part).overflowX !== 'visible') return right;
  return Math.max(right, left + part.scrollWidth);
}

// What of a part can be past the root's right edge: all of a marked part, else the content that is
// wider than the part and shows.
function spills(part: Element, r: DOMRect): number {
  if (part.hasAttribute('data-sk-fit-fixed')) return reach(part, r.right, r.left);
  if (getComputedStyle(part).overflowX !== 'visible') return 0;
  return part.scrollWidth - part.clientWidth > ROUNDING_PX ? r.left + part.scrollWidth : 0;
}

// The width's use where a part reaches past the right edge of a root that is not the box:
// the root's edge is its room, though the box around it has more. Else null.
function pastRoot(root: Element, box: Element, spilled: number, near: number): Fitting | null {
  if (box === root || getComputedStyle(root).overflowX !== 'visible') return null;
  const { right, width } = root.getBoundingClientRect();
  // A root with no width (not laid out) is no measure.
  if (width <= 0 || spilled - right <= ROUNDING_PX) return null;
  return { used: spilled - near, room: right - near + ROUNDING_PX };
}

// How far past the content's bottom edge a part may end and still be taken as flush with it: the
// box's height is a whole number where the layout's is a fraction (a zoom, a display scale of 150 %).
const FLUSH_PX = 0.5;

// What turns a part's stretch off: its own height, a flex grow and a grid's or flex's stretch.
const UNSTRETCH: ReadonlyArray<readonly [string, string]> = [
  ['height', 'auto'],
  ['min-height', '0'],
  ['flex', 'none'],
  ['align-self', 'start'],
];

// The height of an element with nothing in it is the one it is given (Mini Games' least row of a list,
// since v0.63.0, BACKLOG 170): only what a layout stretches it with is turned off. Not so a height in %,
// which is the box's own (a canvas filling it). A browser that cannot say (no `computedStyleMap`,
// Firefox) measures as before: a % height there must not be taken for the part's own.
const ownHeight = (part: HTMLElement): boolean => {
  const styles = (part as { computedStyleMap?: () => { get: (name: string) => unknown } })
    .computedStyleMap;
  if (part.childNodes.length > 0 || styles === undefined) return false;
  return !String(styles.call(part).get('height')).includes('%');
};
const UNGROW = UNSTRETCH.filter(([name]) => name === 'flex' || name === 'align-self');

// How far an element reaches down at the height its content needs, as it would be were it not
// stretched or squeezed by the layout it is in: its stretch, height and flex turned off for the
// measure, the style it was given put back at once.
function naturalBottom(part: HTMLElement, top: number): number {
  const { style } = part;
  const off = ownHeight(part) ? UNGROW : UNSTRETCH;
  const kept = off.map(([name]): [string, string, string] => [
    name,
    style.getPropertyValue(name),
    style.getPropertyPriority(name),
  ]);
  for (const [name, value] of off) style.setProperty(name, value, 'important');
  try {
    return top + part.getBoundingClientRect().height + hidden(part);
  } finally {
    for (const [name, value, priority] of kept) {
      if (value === '') style.removeProperty(name);
      else style.setProperty(name, value, priority);
    }
  }
}

// How far a part reaches down: its bottom and what a clipping box in it has hidden. A part that
// ends flush with the box's bottom edge is measured at its natural height (v0.60.2, K168).
function reachDown(part: Element, r: DOMRect, edge: number): number {
  if (
    !(part instanceof HTMLElement) ||
    r.bottom <= edge - ROUNDING_PX ||
    r.bottom > edge + FLUSH_PX
  ) {
    return r.bottom + hidden(part);
  }
  return naturalBottom(part, r.top);
}

// The screen's fixed parts: the marked ones, else every child that is not for screen readers only
// (a label beside the parts takes no room).
function partsOf(root: HTMLElement): Element[] {
  const marked = root.querySelectorAll('[data-sk-fit-fixed]');
  return marked.length > 0 ? [...marked] : [...root.children].filter((c) => !visuallyHidden(c));
}

// How much the box, the root and its parts hold past their own sizes, in px: what grows when a
// content grows in a box that keeps its size. A root or part that scrolls by design holds what it
// holds; the box is the fit's room, so what grows in it counts though it scrolls (since v0.64.0).
export function spilledOver(root: HTMLElement, box: HTMLElement): number {
  let over = 0;
  for (const e of new Set([box, root, ...partsOf(root)])) {
    if (e !== box && /auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    over += Math.max(0, e.scrollHeight - e.clientHeight - HIDDEN_OVER_PX);
    over += Math.max(0, e.scrollWidth - e.clientWidth - HIDDEN_OVER_PX);
  }
  return over;
}

export interface Fitting {
  readonly used: number;
  readonly room: number;
  // The box is laid out but has no height while content stands in it (since v0.60.3, K168).
  readonly collapsed?: true;
}

// The share of its room a measurement uses; an axis with no room never decides, but a box that has
// collapsed around content decides: nothing fits in it.
const share = (f: Fitting): number =>
  f.room > 0 ? f.used / f.room : f.collapsed === true ? Number.POSITIVE_INFINITY : -1;

// The measurement that decides: `other` where it uses more of its room.
const tighter = (one: Fitting, other: Fitting | null): Fitting =>
  other !== null && share(other) > share(one) ? other : one;

// A box that is on the page and has no height (a grid row squeezed to 0, a flex item shrunk away),
// while content stands in it, is not a fit however little the parts reach: the content is not seen.
// A box that is not laid out at all (`display: none`) is no such box.
function collapsedAround(box: HTMLElement): boolean {
  return (
    box.clientHeight <= ROUNDING_PX &&
    box.scrollHeight - box.clientHeight > ROUNDING_PX &&
    box.getClientRects().length > 0
  );
}

// The padding and border of the root on one side, where the root is not the box itself (then the
// box's own padding is counted).
function after(style: CSSStyleDeclaration | null, side: 'Bottom' | 'Right'): number {
  if (style === null) return 0;
  return (
    (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0)
  );
}

// How far the fixed parts reach in the box's content, from its top and left edge, and the box's
// room: on the tighter axis.
export function measure(root: HTMLElement, box: HTMLElement): Fitting {
  const parts = partsOf(root);
  const b = box.getBoundingClientRect();
  const top = b.top + box.clientTop - box.scrollTop;
  const left = b.left + box.clientLeft - box.scrollLeft;
  const y = { low: top, high: top, near: left, far: left, spilled: left };
  const style = getComputedStyle(box);
  // The root's own padding and border after its last part are content of the screen too (v0.60.0).
  const own = box === root ? null : getComputedStyle(root);
  const tail = (parseFloat(style.paddingBottom) || 0) + after(own, 'Bottom');
  const edge = top + box.clientHeight - tail;
  for (const part of parts) {
    const r = part.getBoundingClientRect();
    y.low = Math.min(y.low, r.top);
    y.high = Math.max(y.high, reachDown(part, r, edge));
    y.near = Math.min(y.near, r.left);
    y.far = Math.max(y.far, reach(part, r.right, r.left));
    y.spilled = Math.max(y.spilled, spills(part, r));
  }
  // A root whose layout squeezes its parts under a height it is given (a grid of `auto` beside `1fr`)
  // shows them over one another and counts them as fitting: at its natural height they stack (v0.60.3).
  // A scrolling box's "More below" strip is room too: it goes once the content fits (./scrollMore).
  let room = box.clientHeight + stripShown(box);
  if (box !== root) {
    const r = root.getBoundingClientRect();
    const natural = naturalBottom(root, r.top);
    y.high = Math.max(y.high, natural - after(own, 'Bottom'));
    // A root shorter than its content (a height it is given, below the box's) is its own box: its
    // content past the root's edge is cut or lies over what is below it, whatever room the box has.
    if (natural - r.bottom > ROUNDING_PX) room = Math.min(room, r.bottom - y.low);
  }
  const tall: Fitting = collapsedAround(box)
    ? { used: Math.max(y.high - y.low + tail, box.scrollHeight), room: 0, collapsed: true }
    : { used: y.high - y.low + tail, room };
  const wide = {
    used: y.far - y.near + (parseFloat(style.paddingRight) || 0) + after(own, 'Right'),
    // A block fills the box's width exactly, which is no overflow: the pixel kept back for rounding
    // is given back on this axis (a width is never squeezed by shrinking a block).
    room: box.clientWidth > 0 ? box.clientWidth + ROUNDING_PX : 0,
  };
  return tighter(tighter(tall, wide), pastRoot(root, box, y.spilled, y.near));
}
