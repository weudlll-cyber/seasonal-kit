/* eslint-disable max-lines -- the in-page helpers call each other by name and are shipped to the page as source text, where an imported name is renamed and fails (K283): they stay in one file, so `shown` and the motion it asks (`inMotion`, `stillRunning`) are found together */
/**
 * @file   src/testing/probeBase.ts
 * @brief  The probe's shared in-page helpers: names, controls, boxes, what is clipped and seen.
 *
 * Responsibility: `nameOf` names an element for a report (`plainName` without its text and place,
 *                 `rowMark` the place's one spelling); `meet` is two boxes' common part;
 *                 `clipsOf` what the ancestors let be seen (the scrolling boxes, and the hard
 *                 clips: hidden or clip); `unit` the page zoom, window px per page px (since v0.58.0); `shown` whether a reader sees it
 *                 (visible, and no 1 px box for screen readers only); `textBoxes` the boxes of an element's own text;
 *                 `inText` WCAG 2.5.8's inline exception; `controls` what can be pressed or typed
 *                 into; `seenBox` what the ancestors leave of an element's box; `reachBox` (K318) what of it a
 *                 pointer reaches: that, less what a held own row's plate (`plateOf`) covers (`uncovered`
 *                 takes one cover off one box); `windowBox` the
 *                 window; `isEmpty` a box with nothing in it; `inSight` whether any of an element
 *                 is in the window and unclipped; `marked` adds `notVisible`'s words to a finding
 *                 about an element that is not (since v0.39.0); `drawnBox` (since v0.60.6) the box of
 *                 what an element draws, an SVG shape's through its transform and a group's none. ./probe puts these functions into the page as
 *                 source text, where they call each other by name, so they use nothing imported;
 *                 the rules (./probeRules, ./probeTargets) get them as the object `BASE`, since a
 *                 test's or Playwright's own build renames imported names inside a function's
 *                 source.
 *                 `stillRunning` (K283, moved here from ./sweepMotion) lists the animations and transitions that run and end, of the
 *                 page or of one element and its ancestors, and the wait for rest reads that list. `inMotion` (K287) is the one
 *                 notion of "moving" for a part: such an animation or transition on it or an ancestor, the game's
 *                 `data-sk-motion` on it or an ancestor, or a box that is not where `noteBoxes` read it (`forgetBoxes` drops
 *                 them); `shown` is no for a part in motion, so no rule (cut, cover, overlap, target) judges it.
 * Source:         ./probe.ts, moved here unchanged (v0.36.0); from seasonal-bingo-royale
 *                 e2e/acceptance/fitProbe.ts at 8d20904.
 */
export interface Rect {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

// A check that goes through many elements, one at a time: it offers a break after each (`yield`), so a
// played match can let the page paint inside a check, and returns what it found (since v0.63.0).
export type Steps<T> = Generator<undefined, T>;

// The mark of a row's place in a name, the one place it is written (audit 10-4): ./playPlace reads
// it back with a pattern made from this function, so the two cannot drift apart.
function rowMark(place: number): string {
  return ` {row ${String(place)}}`;
}

// An element without its text and its place: the nearest test id, the tag and its first two classes.
function plainName(el: Element): string {
  const classes = [...el.classList].slice(0, 2).map((c) => `.${c}`);
  const own = `${el.tagName.toLowerCase()}${classes.join('')}`;
  const id = el.closest('[data-testid]')?.getAttribute('data-testid');
  return `${id === undefined || id === null ? '' : `[${id}] `}${own}`;
}

// A short name for a report: its plain name, its text and, in a list, the place of its row (since
// v0.64.0): a run is compared by the place, not by who stands there.
function nameOf(el: Element): string {
  const text = el.textContent.trim().slice(0, 30);
  const row = el.closest('li, tr, [role=row], [role=listitem]');
  const rows = [...(row?.parentElement?.children ?? [])].filter((c) => c.tagName === row?.tagName);
  const place = row === null ? '' : rowMark(rows.indexOf(row) + 1);
  return `${plainName(el)}${text === '' ? '' : ` "${text}"`}${place}`;
}

function meet(a: Rect, b: Rect): Rect {
  return {
    top: Math.max(a.top, b.top),
    left: Math.max(a.left, b.left),
    bottom: Math.min(a.bottom, b.bottom),
    right: Math.min(a.right, b.right),
  };
}

// Where a box that clips shows its content: inside its borders (its padding box), as a browser clips.
// A bottom border cuts the view of what lies under it (the heading fold's cut, removed in the prototype), so a row under it is not seen.
function paddingBox(el: Element): Rect {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  const u = unit(el);
  const border = (side: string): number => (Number.parseFloat(side) || 0) * u;
  return {
    top: box.top + border(style.borderTopWidth),
    left: box.left + border(style.borderLeftWidth),
    bottom: box.bottom - border(style.borderBottomWidth),
    right: box.right - border(style.borderRightWidth),
  };
}

// More than two pixels in both directions in common: fractions and borders touching are none.
function crosses(one: Rect, two: Rect): boolean {
  const both = meet(one, two);
  return both.right - both.left > 2 && both.bottom - both.top > 2;
}

// What the ancestors let be seen: the scrolling boxes, and the hard clips (hidden or clip).
function clipsOf(el: Element): { scroll: Rect; hard: Rect; scrolls: boolean } {
  const all = { top: -1e9, left: -1e9, bottom: 1e9, right: 1e9 };
  let scroll: Rect = all;
  let hard: Rect = all;
  for (let a: Element | null = el; a !== null && a !== document.body; a = a.parentElement) {
    const style = getComputedStyle(a);
    const flow = `${style.overflowX} ${style.overflowY}`;
    if (/auto|scroll/.test(flow)) scroll = meet(scroll, paddingBox(a));
    if (/hidden|clip/.test(flow)) hard = meet(hard, paddingBox(a));
  }
  return { scroll, hard, scrolls: scroll !== all };
}

// Window px per page px: 1, or the page zoom (CSS `zoom` on the root) where there is one. Read off
// the nearest box wide enough for the rounding of its layout width not to matter.
function unit(el: Element): number {
  for (let a: Element | null = el; a !== null; a = a.parentElement) {
    const wide = a instanceof HTMLElement ? a.offsetWidth : 0;
    const ratio = wide >= 50 ? a.getBoundingClientRect().width / wide : 0;
    // Within 2 % of 1 it is no zoom: the layout width is rounded, and a part of a pixel would
    // show as one.
    if (ratio > 0) return Math.abs(ratio - 1) < 0.02 ? 1 : ratio;
  }
  return 1;
}

// The kit's one knowledge of which motion is "still moving" (K283), in the page: the wait for rest (./sweepMotion)
// runs it there as it is, and `shown` below asks it about one element. It stays in this file, since an imported name
// is renamed inside a function's source, and it uses nothing imported. With `within` an element, only the motion of
// that element and its ancestors is listed.
// In the page: what still moves, by name, those declared apart; null where the page cannot list
// its animations.
export function stillRunning(excused: readonly string[], within?: Element | null): string[] | null {
  if (typeof document.getAnimations !== 'function') return null;
  const partOf = (a: Animation): Element | null =>
    (a.effect as { target?: Element | null } | null)?.target ?? null;
  const named = (a: Animation): string => {
    const part = partOf(a);
    if (part === null) return 'an animation';
    return [part.tagName.toLowerCase(), ...[...part.classList].slice(0, 1)].join('.');
  };
  // One that a scroll drives (the foot shadow of a list, v0.67.4) moves with the scroll, never by
  // itself: it is no motion to wait for. Its timeline (a `ScrollTimeline` or a `ViewTimeline`, which the types here do not
  // have) has a `source`; the document's has none. One with no timeline at all (the foot shadow of a box with no
  // child to time it by, or whose last child is not shown: the name finds nothing) stays pending and never moves.
  const byScroll = (a: Animation): boolean =>
    a.timeline === null || Reflect.has(a.timeline, 'source');
  // With `within`: the animation's part is that element or one of its ancestors.
  const moves = (a: Animation): boolean => !within || (partOf(a)?.contains(within) ?? false);
  return document
    .getAnimations()
    .filter(
      (a) =>
        (a.playState === 'running' || a.pending) &&
        !byScroll(a) &&
        a.effect?.getComputedTiming().endTime !== Infinity &&
        moves(a) &&
        !excused.some((selector) => partOf(a)?.closest(selector)),
    )
    .map(named);
}

// The page's boxes as they were at one moment, kept by `noteBoxes` for `inMotion`; none where nothing was noted.
// In the page, by name like the other helpers: the played match notes them just before a pass and the pass clears them.
function noteBoxes(): void {
  const seen = new WeakMap<Element, number[]>();
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    seen.set(el, [r.left, r.top, r.width, r.height]);
  }
  Reflect.set(globalThis, '__skBoxes', seen);
}

function forgetBoxes(): void {
  Reflect.deleteProperty(globalThis, '__skBoxes');
}

// The kit's one notion of "moving" for a part (K287), the probe's, the sweep's and the played match's: the part, or one
// of its ancestors, runs an animation or transition that ends (`stillRunning`: it is entering or leaving), the game marks
// it or an ancestor `data-sk-motion` (a ball rolling, a drum turning), or its box is not where `noteBoxes` read it a
// moment ago, whatever drives it (a script, a timer, a spring). A part in motion is not judged: it is in no place yet.
// One that stays over another at rest is none of these and is judged.
function inMotion(el: Element): boolean {
  if ((stillRunning([], el) ?? []).length > 0 || el.closest('[data-sk-motion]') !== null) {
    return true;
  }
  const noted = Reflect.get(globalThis, '__skBoxes') as WeakMap<Element, number[]> | undefined;
  const before = noted?.get(el);
  if (before === undefined) return false;
  const r = el.getBoundingClientRect();
  return [r.left, r.top, r.width, r.height].some((v, i) => Math.abs(v - (before[i] ?? v)) > 0.5);
}

// Seen by the reader: visible and not a 1 px box for screen readers only (1 page px, whatever the
// zoom, since v0.58.0).
function shown(el: Element): boolean {
  // A part in motion (it, or one of its ancestors, enters, is marked as moving or has moved since the boxes were noted)
  // is outside its place for a moment: it is not judged then, K283 and K287. One that stays so for good (half
  // transparent, outside) has no motion and is judged.
  if (inMotion(el)) return false;
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
  const box = el.getBoundingClientRect();
  const page = unit(el);
  // Under a zoom the measured unit is good to about 1 %: a 1 px box must not read as more.
  const least = page === 1 ? 1 : 1.05;
  return box.width / page > least && box.height / page > least;
}

// The boxes of an element's own text.
function textBoxes(el: Element): Rect[] {
  return [...el.childNodes].flatMap((node) => {
    if (node.nodeType !== Node.TEXT_NODE || (node.textContent ?? '').trim() === '') return [];
    const range = document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()].filter((r) => r.width >= 2 && r.height >= 2);
  });
}

// A link among words of its parent: WCAG 2.5.8's inline exception.
function inText(el: Element): boolean {
  if (el.tagName !== 'A' || getComputedStyle(el).display !== 'inline') return false;
  return [...(el.parentElement?.childNodes ?? [])].some(
    (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '',
  );
}

function controls(): Element[] {
  return [
    ...document.body.querySelectorAll(
      'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]',
    ),
  ];
}

// What of an element can be seen: its box inside what scrolls and clips around it.
function seenBox(el: Element): Rect {
  const { scroll, hard } = clipsOf(el);
  return meet(meet(el.getBoundingClientRect(), scroll), hard);
}

// The part of a box that a covering box leaves, where the cover spans the box's whole width and takes its head or its
// foot (a row held over the rows that scroll under it): the box's edge moves to the cover's. A cover that only
// takes a middle or a corner leaves the box as it is: a pointer still reaches both sides of it.
function uncovered(box: Rect, cover: Rect): Rect {
  const whole = cover.left <= box.left + 0.5 && cover.right >= box.right - 0.5;
  if (!whole || cover.bottom <= box.top || cover.top >= box.bottom) return box;
  if (cover.top <= box.top) return { ...box, top: Math.max(box.top, cover.bottom) };
  if (cover.bottom >= box.bottom) return { ...box, bottom: Math.min(box.bottom, cover.top) };
  return box;
}

// What a held own row (`data-sk-own-held`, `top` or `foot`, K292) paints over the rows that scroll under it: its box
// spread by the gap, the plate in the list's ground (its `box-shadow`, css/scroll-box.css). The gap is the distance
// from the row to the edge of its scrolling box it is held at (the window's, where the page scrolls).
function plateOf(own: Element): Rect {
  const box = own.getBoundingClientRect();
  const { scroll, scrolls } = clipsOf(own);
  const edges = scrolls ? scroll : windowBox();
  const held =
    own.getAttribute('data-sk-own-held') === 'top'
      ? box.top - edges.top
      : edges.bottom - box.bottom;
  const gap = Math.max(0, held);
  return {
    top: box.top - gap,
    left: box.left - gap,
    bottom: box.bottom + gap,
    right: box.right + gap,
  };
}

// What of an element a pointer can reach (K318): what `seenBox` leaves, less what a held own row's plate covers. What the
// plate paints a reader does not see, and a tap on the row lands on the row, so a control of another row does not stand
// there. The own row's own parts, and a control that holds the row, are not covered by it.
function reachBox(el: Element): Rect {
  let box = seenBox(el);
  for (const own of document.body.querySelectorAll('[data-sk-own-held]')) {
    if (!own.contains(el) && !el.contains(own)) box = uncovered(box, plateOf(own));
  }
  return box;
}

function windowBox(): Rect {
  const { clientWidth, clientHeight } = document.documentElement;
  return { top: 0, left: 0, bottom: clientHeight, right: clientWidth };
}

function isEmpty(box: Rect): boolean {
  return box.right - box.left < 1 || box.bottom - box.top < 1;
}

function inSight(el: Element): boolean {
  return !isEmpty(meet(seenBox(el), windowBox()));
}

// What a finding ends with when nothing of its element can be seen (a function, so the page's
// copy and the sweep's read the same words).
export function notVisible(): string {
  return ' (not visible)';
}

function marked(el: Element, finding: string): string {
  return inSight(el) ? finding : `${finding}${notVisible()}`;
}

// The box of what an element draws (since v0.60.6). For HTML it is its own box. For SVG a group (or a
// nested svg, a link) draws nothing of itself: null, its shapes are measured one by one. A shape's box is
// its own box (`getBBox`), its four corners put through its transform to the window: a path's control
// points and the axis-aligned box of a turned group are not content, only what is drawn is.
function drawnBox(el: Element): Rect | null {
  const plain = el.getBoundingClientRect();
  if (!(el instanceof SVGElement) || el.ownerSVGElement === null) return plain;
  if (['g', 'svg', 'a', 'switch'].includes(el.tagName.toLowerCase())) return null;
  const shape = el as SVGGraphicsElement;
  const m = shape.getScreenCTM();
  if (typeof shape.getBBox !== 'function' || m === null) return plain;
  const { x, y, width, height } = shape.getBBox();
  const xs: number[] = [];
  const ys: number[] = [];
  for (const [px, py] of [
    [x, y],
    [x + width, y],
    [x, y + height],
    [x + width, y + height],
  ] as const) {
    xs.push(m.a * px + m.c * py + m.e);
    ys.push(m.b * px + m.d * py + m.f);
  }
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

// The helpers as one object, handed to the rules.
export const BASE = {
  rowMark,
  plainName,
  nameOf,
  meet,
  crosses,
  paddingBox,
  clipsOf,
  unit,
  stillRunning,
  noteBoxes,
  forgetBoxes,
  inMotion,
  shown,
  textBoxes,
  inText,
  controls,
  seenBox,
  uncovered,
  plateOf,
  reachBox,
  windowBox,
  isEmpty,
  inSight,
  notVisible,
  marked,
  drawnBox,
};
export type Base = typeof BASE;
