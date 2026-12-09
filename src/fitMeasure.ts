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
 *                 Used by ./fit `settle`.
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
  for (const part of parts) {
    const r = part.getBoundingClientRect();
    y.low = Math.min(y.low, r.top);
    y.high = Math.max(y.high, r.bottom + hidden(part));
    y.near = Math.min(y.near, r.left);
    y.far = Math.max(y.far, reach(part, r.right, r.left));
  }
  const style = getComputedStyle(box);
  // The root's own padding and border after its last part are content of the screen too (v0.60.0).
  const own = box === root ? null : getComputedStyle(root);
  const tall = {
    used: y.high - y.low + (parseFloat(style.paddingBottom) || 0) + after(own, 'Bottom'),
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
