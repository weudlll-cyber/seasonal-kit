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
 *                 Since v0.64.0 a part that grows into the room a flex column leaves (`flex-grow`) is read
 *                 without that growth, wherever it stands: above another part it is never at the box's
 *                 edge, and its growth counted as content (Cases' organiser's stage, held at the floor).
 *                 Since v0.64.1 (K184) the parts that end flush with the box's edge are all read at their
 *                 natural height in one layout, after the other reads (each was a layout of the whole screen).
 *                 Since v0.66.3 (BACKLOG 175) a box whose height is its content's has no height limit
 *                 (`free`): its width and the ceiling decide (Cases' phone stage stood at the floor).
 *                 Since v0.66.3 a part's bottom margin is room it takes (`marginBelow`): a game's air under
 *                 its lowest panel was uncounted, and a panel taller than its rows ate it.
 *                 Since v0.66.7 (K203, BACKLOG 179) a part that stands below a box that scrolls or clips
 *                 between it and the fit's box counts the px as used (`clippedBy`, ./fitClip): that box is the
 *                 part's room where it is lower than the fit's (a game's result grid 2 px lower).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here
 *                 from ./fit in v0.58.0); the width is new (Bingo wish 2, 2026-12-09).
 */

import {
  heightFollowsContent,
  hidden,
  HIDDEN_OVER_PX,
  marginBelow,
  naturalBottom,
  naturalBottoms,
  paintClipped,
  ungrow,
  visuallyHidden,
} from './fitParts.js';
import { GAVE_WAY } from './fitGiveWay.js';
import { LEAST, LEAST_ASK } from './fitScroll.js';
import { clippedBy } from './fitClip.js';
import { stripShown } from './scrollMore.js';
import { liftCuts } from './wholeRowsCut.js';

// The pixel of rounding (K168): a box's size is a whole number of CSS px where its layout is a
// fraction (a browser zoom, a display scale of 150 %), and so is the content's. `limitOf` says which
// way it goes on each axis: a height must stay this far under the box, so nothing is a pixel over; a
// width may stand this far past it (since v0.64.0), since no smaller scale moves a column that ends
// a fraction past an edge.
export const ROUNDING_PX = 1;

// How far a part reaches to the right: its own box, and what spills out of it visibly (a card
// wider than its parent). A part that scrolls sideways by design is its own box.
function reach(part: Element, right: number, left: number): number {
  if (getComputedStyle(part).overflowX !== 'visible' || paintClipped(part)) return right;
  return Math.max(right, left + part.scrollWidth);
}

// What of a part can be past the root's right edge: all of a marked part, else the content that is
// wider than the part and shows.
function spills(part: Element, r: DOMRect): number {
  if (part.hasAttribute('data-sk-fit-fixed')) return reach(part, r.right, r.left);
  if (getComputedStyle(part).overflowX !== 'visible' || paintClipped(part)) return 0;
  return part.scrollWidth - part.clientWidth > ROUNDING_PX ? r.left + part.scrollWidth : 0;
}

// The width's use where a part reaches past the right edge of a root that is not the box:
// the root's edge is its room, though the box around it has more. Else null.
function pastRoot(root: Element, box: Element, spilled: number, near: number): Fitting | null {
  if (box === root || getComputedStyle(root).overflowX !== 'visible') return null;
  const { right, width } = root.getBoundingClientRect();
  // A root with no width (not laid out) is no measure.
  if (width <= 0 || spilled - right <= ROUNDING_PX) return null;
  return { used: spilled - near, room: right - near + ROUNDING_PX, wide: true };
}

// How far past the content's bottom edge a part may end and still be taken as flush with it: the
// box's height is a whole number where the layout's is a fraction (a zoom, a display scale of 150 %).
const FLUSH_PX = 0.5;

// Whether a part ends flush with the box's bottom edge: it is measured at its natural height
// (v0.60.2, K168).
const isFlush = (part: Element, r: DOMRect, edge: number): part is HTMLElement =>
  part instanceof HTMLElement && r.bottom > edge - ROUNDING_PX && r.bottom <= edge + FLUSH_PX;

// How far the parts reach, in the box's content: top, bottom, left, right and what spills.
interface Reach {
  low: number;
  high: number;
  near: number;
  far: number;
  spilled: number;
}

// Where the parts reach. Down, a part's bottom and what a clipping box in it has hidden; the flush
// ones at their natural height, all read in one layout after the others (v0.64.1: each was a layout
// of its own, between reads of the others).
function reachOf(parts: readonly Element[], edge: number, y: Reach, box: Element): void {
  const flush: Array<readonly [HTMLElement, number]> = [];
  // The air under each part that has a box (one with none, as in a test's DOM, takes none).
  const air = new Map<Element, number>();
  for (const part of parts) {
    const r = part.getBoundingClientRect();
    y.low = Math.min(y.low, r.top);
    // A box that scrolls or clips between the part and the fit's box is the part's room, where it is lower
    // (v0.66.7, ./fitClip): what stands below it is used, as if it stood that far below the fit's box.
    const past = clippedBy(part, r.bottom, box);
    if (past > 0) y.high = Math.max(y.high, edge + past);
    air.set(part, r.width > 0 || r.height > 0 ? marginBelow(part) : 0);
    if (isFlush(part, r, edge)) flush.push([part, r.top]);
    else y.high = Math.max(y.high, r.bottom + hidden(part) + (air.get(part) as number));
    y.near = Math.min(y.near, r.left);
    y.far = Math.max(y.far, reach(part, r.right, r.left));
    y.spilled = Math.max(y.spilled, spills(part, r));
  }
  const natural = naturalBottoms(flush);
  for (const [i, [part]] of flush.entries()) {
    y.high = Math.max(y.high, (natural[i] as number) + (air.get(part) as number));
  }
}

// The screen's fixed parts: the marked ones, else every child that is not for screen readers only
// (a label beside the parts takes no room).
function partsOf(root: HTMLElement): Element[] {
  const marked = root.querySelectorAll('[data-sk-fit-fixed]:not([' + GAVE_WAY + '])');
  return marked.length > 0
    ? [...marked]
    : [...root.children].filter((c) => !visuallyHidden(c) && !c.hasAttribute(GAVE_WAY));
}

// How much the box, the root and its parts hold past their own sizes, in px: what grows when a
// content grows in a box that keeps its size. A root or part that scrolls by design holds what it
// holds; the box is the fit's room, so what grows in it counts though it scrolls (since v0.64.0).
export function spilledOver(root: HTMLElement, box: HTMLElement): number {
  let over = 0;
  for (const e of new Set([box, root, ...partsOf(root)])) {
    if (e !== box && /auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    // What a paint-contained part holds past its box is never seen (v0.64.2).
    if (paintClipped(e)) continue;
    over += Math.max(0, e.scrollHeight - e.clientHeight - HIDDEN_OVER_PX);
    over += Math.max(0, e.scrollWidth - e.clientWidth - HIDDEN_OVER_PX);
  }
  return over;
}

export interface Fitting {
  readonly used: number;
  readonly room: number;
  // A width, whose room already holds the rounding it may stand past the box.
  readonly wide?: true;
  // The box is laid out but has no height while content stands in it (since v0.60.3, K168).
  readonly collapsed?: true;
  // The box is as high as its content at every scale: its height is no limit (since v0.66.3).
  readonly free?: true;
}

// The most a measurement may use and still fit.
export const limitOf = ({ room, wide, free }: Fitting): number =>
  free === true ? Number.POSITIVE_INFINITY : Math.max(wide === true ? room : room - ROUNDING_PX, 0);

// The share of that a measurement uses (over 1 does not fit, so the axis with the larger share
// decides for both); an axis with no room never decides, but a box that has collapsed around content
// decides: nothing fits in it.
const share = (f: Fitting): number => {
  if (f.room > 0) return f.used / Math.max(limitOf(f), Number.MIN_VALUE);
  return f.collapsed === true ? Number.POSITIVE_INFINITY : -1;
};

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

// A list box scrolls down, never sideways: a table wider than its box has a column cut at this scale
// (v0.66.2, Mini Games' standings at 1024x600). Only a table: any other list may stand a few px wider
// on purpose (a negative margin), and no scale would change that. The widest share decides.
function cutSideways(root: Element, found: Fitting): Fitting {
  let worst = found;
  for (const list of root.querySelectorAll('.sk-scroll-box')) {
    if (list.clientWidth <= 0 || list.scrollWidth - list.clientWidth <= ROUNDING_PX) continue;
    if (list.querySelector('table') === null) continue;
    const room = list.clientWidth + ROUNDING_PX;
    worst = tighter(worst, { wide: true, used: list.scrollWidth, room });
  }
  return worst;
}

// How far the fixed parts reach in the box's content, from its top and left edge, and the box's
// room: on the tighter axis.
export function measure(root: HTMLElement, box: HTMLElement): Fitting {
  const parts = partsOf(root);
  // A list box cut to whole rows is read at its full height (./wholeRowsCut).
  const recut = liftCuts(root, box);
  // A least height in px is read at the scale it is judged at, not at the last one (v0.66.2).
  for (const part of root.querySelectorAll(`[${LEAST}]`)) part.dispatchEvent(new Event(LEAST_ASK));
  const restore = ungrow(parts, box);
  try {
    return reading(root, box, parts);
  } finally {
    restore();
    recut();
  }
}

// The height reading, or no limit where the box is as high as its content. That is asked only where the
// content stands within a pixel of the box's edge, as it does at the largest scale that fits.
function heightOf(box: HTMLElement, found: Fitting): Fitting {
  const { used, room } = found;
  const edge = used > room - ROUNDING_PX && used <= room + ROUNDING_PX;
  return edge && heightFollowsContent(box) ? { used, room: 0, free: true } : found;
}

// The reading itself, of parts no layout growth stands in.
function reading(root: HTMLElement, box: HTMLElement, parts: readonly Element[]): Fitting {
  const b = box.getBoundingClientRect();
  const top = b.top + box.clientTop - box.scrollTop;
  const left = b.left + box.clientLeft - box.scrollLeft;
  const y: Reach = { low: top, high: top, near: left, far: left, spilled: left };
  const style = getComputedStyle(box);
  // The root's own padding and border after its last part are content of the screen too (v0.60.0).
  const own = box === root ? null : getComputedStyle(root);
  const tail = (parseFloat(style.paddingBottom) || 0) + after(own, 'Bottom');
  const edge = top + box.clientHeight - tail;
  reachOf(parts, edge, y, box);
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
    : heightOf(box, { used: y.high - y.low + tail, room });
  const wide: Fitting = {
    wide: true,
    used: y.far - y.near + (parseFloat(style.paddingRight) || 0) + after(own, 'Right'),
    // A block fills the box's width exactly, and a column may end a fraction past it: neither is an
    // overflow.
    room: box.clientWidth > 0 ? box.clientWidth + ROUNDING_PX : 0,
  };
  return cutSideways(root, tighter(tighter(tall, wide), pastRoot(root, box, y.spilled, y.near)));
}
