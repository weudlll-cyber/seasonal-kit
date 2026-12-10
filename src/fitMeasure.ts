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
 *                 Used by ./fitSettle `settle`.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here
 *                 from ./fit in v0.58.0); the width is new (Bingo wish 2, 2026-12-09).
 */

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
// clips or scrolls has hidden, text for screen readers apart.
function hidden(part: Element): number {
  let most = 0;
  for (const e of [part, ...part.querySelectorAll('*')]) {
    const over = e.scrollHeight - e.clientHeight;
    if (over <= HIDDEN_OVER_PX || getComputedStyle(e).overflowY === 'visible') continue;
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

// How far a part reaches down: its bottom and what a clipping box in it has hidden. A part that
// ends flush with the box's bottom edge is measured at the height its content needs, as it would be
// were it not stretched (v0.60.2, K168); the style it was given is put back at once.
function reachDown(part: Element, r: DOMRect, edge: number): number {
  const bottom = r.bottom + hidden(part);
  if (
    !(part instanceof HTMLElement) ||
    r.bottom <= edge - ROUNDING_PX ||
    r.bottom > edge + FLUSH_PX
  ) {
    return bottom;
  }
  const { style } = part;
  const kept = UNSTRETCH.map(([name]): [string, string, string] => [
    name,
    style.getPropertyValue(name),
    style.getPropertyPriority(name),
  ]);
  for (const [name, value] of UNSTRETCH) style.setProperty(name, value, 'important');
  try {
    return r.top + part.getBoundingClientRect().height + hidden(part);
  } finally {
    for (const [name, value, priority] of kept) {
      if (value === '') style.removeProperty(name);
      else style.setProperty(name, value, priority);
    }
  }
}

export interface Fitting {
  readonly used: number;
  readonly room: number;
}

// The share of its room a measurement uses; an axis with no room never decides.
const share = (f: Fitting): number => (f.room > 0 ? f.used / f.room : -1);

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
  const marked = root.querySelectorAll<HTMLElement>('[data-sk-fit-fixed]');
  // A label for screen readers beside the parts takes no room either.
  const parts =
    marked.length > 0 ? [...marked] : [...root.children].filter((c) => !visuallyHidden(c));
  const b = box.getBoundingClientRect();
  const top = b.top + box.clientTop - box.scrollTop;
  const left = b.left + box.clientLeft - box.scrollLeft;
  const y = { low: top, high: top, near: left, far: left };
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
  }
  const tall = {
    used: y.high - y.low + tail,
    room: box.clientHeight,
  };
  const wide = {
    used: y.far - y.near + (parseFloat(style.paddingRight) || 0) + after(own, 'Right'),
    // A block fills the box's width exactly, which is no overflow: the pixel kept back for rounding
    // is given back on this axis (a width is never squeezed by shrinking a block).
    room: box.clientWidth > 0 ? box.clientWidth + ROUNDING_PX : 0,
  };
  return share(wide) > share(tall) ? wide : tall;
}
