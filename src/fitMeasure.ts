/**
 * @file   src/fitMeasure.ts
 * @brief  What a fitted screen's fixed parts take of the box they must fit, on both axes (prototype "simple fit").
 *
 * Responsibility: `measure(root, box)` names the screen's fixed parts (`[data-sk-fit-fixed]`, else all its
 *                 children; text only for screen readers is no part) and says how far they reach down and to the
 *                 right in the box's content, and how much room the box has. The tighter axis (the larger share of
 *                 its room used) is the one returned, so one number decides; an axis with no room (a box with no
 *                 width, as in a test's DOM) is left out. A part is read at its natural height: a part that grows
 *                 into the room a flex column leaves (`flex-grow`) has that growth turned off for the reading
 *                 (`ungrow`), and a part that ends flush with the box's bottom edge, as a grid or flex does that takes
 *                 the height a docked strip leaves, has its stretch, height and flex turned off for the reading
 *                 (`naturalBottoms`), the style it was given put back at once. A drawing box (`data-sk-draw`) keeps
 *                 its own least height. The root's own padding and border after its last part count where the root
 *                 is not the box. A box with no height while content stands in it is `collapsed`: nothing fits in it.
 *                 The lists (`.sk-scroll-box`) are read as the fit asks (`reading`, ./fitScroll): with their least
 *                 rows, the least height a list asks in px is first renewed (`renewLeast`, ./leastRows).
 *                 Used by ./fitSettle `settle`. What the full measure of v0.67.6 did more (the margin under a part,
 *                 what a clipping box hides, content past a narrower root, a box as high as its content, a table cut
 *                 sideways) is removed: no screen of the three games' pictures needed it (K259).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (the height, moved here from ./fit in
 *                 v0.58.0), reduced.
 */
import { scrollOf } from './fitScroll.js';
import { renewLeast } from './leastRows.js';

// The pixel of rounding (K168): a box's size is a whole number of CSS px where its layout is a fraction (a browser
// zoom, a display scale of 150 %). A height must stay this far under the box so nothing is a pixel over; a width may
// stand this far past it, since no smaller scale moves a column that ends a fraction past an edge.
const ROUNDING_PX = 1;

// How far past the content's bottom edge a part may end and still be taken as flush with it.
const FLUSH_PX = 0.5;

export interface Fitting {
  readonly used: number;
  readonly room: number;
  // A width, whose room already holds the rounding it may stand past the box.
  readonly wide?: true;
  // The box is laid out but has no height while content stands in it.
  readonly collapsed?: true;
}

// The most a measurement may use and still fit.
export const limitOf = ({ room, wide }: Fitting): number =>
  Math.max(wide === true ? room : room - ROUNDING_PX, 0);

// The share of that a measurement uses (over 1 does not fit); an axis with no room never decides, but a box that has
// collapsed around content does: nothing fits in it.
const share = (f: Fitting): number => {
  if (f.room > 0) return f.used / Math.max(limitOf(f), Number.MIN_VALUE);
  return f.collapsed === true ? Number.POSITIVE_INFINITY : -1;
};

// Whether a box is there for screen readers only (`.sk-visually-hidden`): a box a pixel high and wide that clips.
function visuallyHidden(e: Element): boolean {
  if (e.clientWidth > 1 || e.clientHeight > 1) return false;
  const { overflowY, clipPath } = getComputedStyle(e);
  return overflowY !== 'visible' || clipPath.startsWith('inset(');
}

// The screen's fixed parts: the marked ones, else every child that is not for screen readers only.
function partsOf(root: HTMLElement): HTMLElement[] {
  const marked = root.querySelectorAll('[data-sk-fit-fixed]');
  const all =
    marked.length > 0 ? [...marked] : [...root.children].filter((c) => !visuallyHidden(c));
  return all.filter((part): part is HTMLElement => part instanceof HTMLElement);
}

// Sets the given styles over an element's own, and returns what puts its own back.
type Decls = ReadonlyArray<readonly [string, string]>;
function override(el: HTMLElement, decls: Decls): () => void {
  const { style } = el;
  // An inline `flex` shorthand takes its longhands with it when it is removed.
  const names = decls.flatMap(([name]) =>
    name === 'flex' ? ['flex', 'flex-grow', 'flex-shrink', 'flex-basis'] : [name],
  );
  const kept = names.map(
    (name) => [name, style.getPropertyValue(name), style.getPropertyPriority(name)] as const,
  );
  for (const [name, value] of decls) style.setProperty(name, value, 'important');
  return () => {
    for (const [name, value, priority] of kept) {
      if (value === '') style.removeProperty(name);
      else style.setProperty(name, value, priority);
    }
  };
}

const UNSTRETCH: Decls = [
  ['height', 'auto'],
  ['min-height', '0'],
  ['flex', 'none'],
  ['align-self', 'start'],
];
// A drawing box keeps its least height: its size is contained, so without it the reading would take it for nothing.
const UNGROW: Decls = UNSTRETCH.filter(([name]) => name === 'flex' || name === 'align-self');
const GROWTH: Decls = [
  ['height', 'auto'],
  ['flex', 'none'],
];

// How far each part reaches down at the height its content needs, all read in one layout.
export function naturalBottoms(items: ReadonlyArray<readonly [HTMLElement, number]>): number[] {
  const restores = items.map(([part]) =>
    override(part, part.hasAttribute('data-sk-draw') ? UNGROW : UNSTRETCH),
  );
  try {
    return items.map(([part, top]) => top + part.getBoundingClientRect().height);
  } finally {
    for (const restore of restores) restore();
  }
}

// Whether a part of a flex column takes the room the others leave: its growth would count as content.
function grows(part: HTMLElement): boolean {
  const column = part.parentElement === null ? null : getComputedStyle(part.parentElement);
  return (
    column !== null &&
    column.display.includes('flex') &&
    column.flexDirection.startsWith('column') &&
    parseFloat(getComputedStyle(part).flexGrow) > 0
  );
}

// Turns that growth off for a reading, and returns what puts it back (a scrolled box keeps its place).
export function ungrow(parts: readonly HTMLElement[], box: HTMLElement): () => void {
  const scrollTop = scrollOf(box);
  const restores = parts.filter(grows).map((part) => override(part, GROWTH));
  return () => {
    for (const restore of restores) restore();
    // A box at its start stays there; only a scrolled one is looked at, after the writes.
    if (scrollTop > 0 && box.scrollTop !== scrollTop) box.scrollTop = scrollTop;
  };
}

// The padding and border of the root on one side, where the root is not the box itself.
function after(style: CSSStyleDeclaration | null, side: 'Bottom' | 'Right'): number {
  if (style === null) return 0;
  return (
    (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0)
  );
}

// Where the parts reach: the bottom (a part flush with the box's edge at its natural height), the left and right.
function reachOf(parts: readonly HTMLElement[], edge: number, from: { top: number; left: number }) {
  let [high, near, far] = [from.top, from.left, from.left];
  const flush: Array<readonly [HTMLElement, number]> = [];
  for (const part of parts) {
    const r = part.getBoundingClientRect();
    if (r.bottom > edge - ROUNDING_PX && r.bottom <= edge + FLUSH_PX) flush.push([part, r.top]);
    else high = Math.max(high, r.bottom);
    near = Math.min(near, r.left);
    far = Math.max(far, r.right);
  }
  for (const bottom of naturalBottoms(flush)) high = Math.max(high, bottom);
  return { high, near, far };
}

// A box as high as its content (a card on a phone, in a page that scrolls) has a client height rounded to a whole
// pixel while the content reads a fraction more or less: the margin of `limitOf` would call it over at every scale,
// down to the floor, with room left on the page. Where the room is the box's own height, nothing scrolls inside the
// box and the content is within a pixel of it, that fraction is noise: the room gets the margin back (Cases start
// card, 390 px wide).
function steadied(room: number, used: number, box: HTMLElement): number {
  const noise =
    room === box.clientHeight &&
    box.scrollHeight <= box.clientHeight &&
    Math.abs(used - room) < ROUNDING_PX;
  return noise ? room + 2 * ROUNDING_PX : room;
}

// The height the box may take: its own, or, where it is taller than a box that clips or scrolls around it (a box as high
// as its content on a phone, in a page that scrolls), what that box shows of it below the box's top. Without this a
// box that grows with its content is never over, and the screen would grow to the ceiling (K261).
function heightRoom(box: HTMLElement): number {
  for (let up = box.parentElement; up !== null; up = up.parentElement) {
    if (getComputedStyle(up).overflowY === 'visible') continue;
    // A box that has no box of its own (`display: contents`) clips nothing, and its height of 0 is no room.
    if (up.getClientRects().length === 0) continue;
    if (up.clientHeight + ROUNDING_PX >= box.clientHeight) return box.clientHeight;
    // The box's top in the clipping box's content, wherever that is scrolled to.
    const at = box.getBoundingClientRect().top - up.getBoundingClientRect().top - up.clientTop;
    return Math.max(up.clientHeight - (at + up.scrollTop), 0);
  }
  return box.clientHeight;
}

// How far the fixed parts reach in the box's content, from its top and left edge, and the box's room: on the tighter
// axis.
export function measure(root: HTMLElement, box: HTMLElement): Fitting {
  const parts = partsOf(root);
  // A least height in px is read at the scale it is judged at, not at the last one.
  renewLeast(root);
  const restore = ungrow(parts, box);
  try {
    const b = box.getBoundingClientRect();
    const [top, left] = [
      b.top + box.clientTop - box.scrollTop,
      b.left + box.clientLeft - box.scrollLeft,
    ];
    const style = getComputedStyle(box);
    const own = box === root ? null : getComputedStyle(root);
    const tail = (parseFloat(style.paddingBottom) || 0) + after(own, 'Bottom');
    const { high, near, far } = reachOf(parts, top + box.clientHeight - tail, { top, left });
    const space = heightRoom(box);
    const used = high - top + tail;
    const collapsed =
      box.clientHeight <= ROUNDING_PX &&
      box.scrollHeight - box.clientHeight > ROUNDING_PX &&
      box.getClientRects().length > 0;
    const tall: Fitting = collapsed
      ? { used: Math.max(used, box.scrollHeight), room: 0, collapsed: true }
      : { used, room: steadied(space, used, box) };
    const wide: Fitting = {
      wide: true,
      used: far - near + (parseFloat(style.paddingRight) || 0) + after(own, 'Right'),
      room: box.clientWidth > 0 ? box.clientWidth + ROUNDING_PX : 0,
    };
    return share(wide) > share(tall) ? wide : tall;
  } finally {
    restore();
  }
}
