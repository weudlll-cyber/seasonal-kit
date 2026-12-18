/**
 * @file   src/fitParts.ts
 * @brief  What one part of a fitted screen holds, at the size its content needs (K168).
 *
 * Responsibility: `hidden(part)` is what a clipping box in it has cut off, `naturalBottoms(items)` (and
 *                 `naturalBottom` for one) how far each reaches with its stretch turned off, all read in one layout, `ungrow(parts, box)` turns a flex column's
 *                 growth off for a whole reading, `visuallyHidden(e)` tells text for screen readers
 *                 only, `heightFollowsContent(box)` whether a box is as high as its content (since
 *                 v0.66.3), `marginBelow(part)` the air a part keeps under it (since v0.66.3). Every style changed is put back at once. Used by ./fitMeasure.
 * Source:         src/fitMeasure.ts at aab8825 (moved; `ungrow` is new in v0.64.0).
 */

// What a clipping box may hide before it counts. scrollHeight is rounded to whole pixels and
// clientHeight down, so 1 px is rounding, not hidden content.
export const HIDDEN_OVER_PX = 1;

// Whether a box is there for screen readers only, by the usual pattern (`.sk-visually-hidden`,
// ../css/shell.css): a box a pixel high and wide that clips, by its overflow or its `clip-path`.
// It hides its content on purpose. A larger box that is clipped away, an entrance about to wipe in,
// say, still takes its room.
export function visuallyHidden(e: Element): boolean {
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

// Whether an element clips what is in it to its own box by paint containment (`contain: paint`, strict or
// content): what lies outside is never seen, so it is no reach of the element, whatever its scroll size says
// (since v0.64.2: a flight trail drawn outside Cases' stage gave it the scroll width of 1594 in a box of 1214).
export const paintClipped = (e: Element): boolean =>
  /paint|strict|content/.test(getComputedStyle(e).contain);

// What a fixed part holds beyond its own box: the most any box in it (itself included) that
// clips has hidden, text for screen readers apart. A box that scrolls by design (overflow auto or
// scroll, with a limit of its own, a max-height in % say) counts by its own box: what is in it is
// reached by scrolling, so it is not hidden (since v0.60.3, K168).
export function hidden(part: Element): number {
  let most = 0;
  for (const e of [part, ...part.querySelectorAll('*')]) {
    const over = e.scrollHeight - e.clientHeight;
    if (over <= HIDDEN_OVER_PX || !/hidden|clip/.test(getComputedStyle(e).overflowY)) continue;
    if (!onPurpose(e, part)) most = Math.max(most, over);
  }
  return most;
}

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
// A drawing box (./drawingBox) keeps its least height too: its size is contained, so without it the
// measure would take it for nothing.
const ownHeight = (part: HTMLElement): boolean => {
  if (part.hasAttribute('data-sk-draw')) return true;
  const styles = (part as { computedStyleMap?: () => { get: (name: string) => unknown } })
    .computedStyleMap;
  if (part.childNodes.length > 0 || styles === undefined) return false;
  return !String(styles.call(part).get('height')).includes('%');
};
const UNGROW = UNSTRETCH.filter(([name]) => name === 'flex' || name === 'align-self');
const GROWTH = UNSTRETCH.filter(([name]) => name === 'flex' || name === 'height');

// What an inline `flex` shorthand takes with it when it is removed (since v0.64.2): an element styled
// `flex-grow: 1` inline lost it at the first measure, as `removeProperty('flex')` removes the longhands too.
const FLEX_PARTS = ['flex', 'flex-grow', 'flex-shrink', 'flex-basis'];

// Sets the given styles over an element's own, and returns what puts its own back.
function override(el: HTMLElement, decls: typeof UNSTRETCH): () => void {
  const { style } = el;
  const names = decls.flatMap(([name]) => (name === 'flex' ? FLEX_PARTS : [name]));
  const kept = names.map((name): [string, string, string] => [
    name,
    style.getPropertyValue(name),
    style.getPropertyPriority(name),
  ]);
  for (const [name, value] of decls) style.setProperty(name, value, 'important');
  return () => {
    for (const [name, value, priority] of kept) {
      if (value === '') style.removeProperty(name);
      else style.setProperty(name, value, priority);
    }
  };
}

// How far each element reaches down (from the top it is given) at the height its content needs, as it
// would be were it not stretched or squeezed by the layout it is in: its stretch, height and flex turned
// off for the measure, the style it was given put back at once. All of them are turned off first and
// read in one layout (since v0.64.1: one after another, each was a layout of the whole screen, and
// each part's own `computedStyleMap` a restyle). A part's natural height does not depend on another
// part's stretch: its own flex and height are off.
export function naturalBottoms(items: ReadonlyArray<readonly [HTMLElement, number]>): number[] {
  // What each is asked first: the answer reads the style, which the first override would make stale.
  const plan = items.map(([part]) => [part, ownHeight(part) ? UNGROW : UNSTRETCH] as const);
  const restores = plan.map(([part, decls]) => override(part, decls));
  try {
    return items.map(([part, top]) => top + part.getBoundingClientRect().height + hidden(part));
  } finally {
    for (const restore of restores) restore();
  }
}

// The air a part keeps under it (since v0.66.3, Mini Games' Placings panel at 1280x630): its bottom margin
// is room it takes, as a game that asks for it means, and what stood in it was a part past the box.
export const marginBelow = (part: Element): number =>
  Math.max(0, parseFloat(getComputedStyle(part).marginBottom) || 0);

// One element's: never above its own top.
export const naturalBottom = (part: HTMLElement, top: number): number =>
  Math.max(top, ...naturalBottoms([[part, top]]));

// Whether a part is or holds a box that scrolls by design. The answer is read from the style of every
// node in it, so it is kept per part (since v0.64.2, Bingo's round: 757 ms of one task went into this
// loop, a computed style per descendant at every fitting). It is kept for as long as nothing in the part
// or on the root changes (a mutation observer says so) and the window and the root's font are the
// same (a media query or a unit that changes overflow does so only then).
interface Scroller {
  readonly holds: boolean;
  readonly look: string;
  readonly watch: MutationObserver;
}
const scrollers = new WeakMap<Element, Scroller>();
const lookOf = (): string =>
  `${String(innerWidth)}x${String(innerHeight)}:${getComputedStyle(document.documentElement).fontSize}`;

// Whether anything but the fit's own writes (inline styles, its `data-sk-fit…` marks) changed.
const changed = (watch: MutationObserver): boolean =>
  watch
    .takeRecords()
    .some(
      (r) => r.type !== 'attributes' || !/^(style|data-sk-fit.*)$/.test(String(r.attributeName)),
    );

function holdsScroller(part: Element): boolean {
  const look = lookOf();
  const kept = scrollers.get(part);
  if (kept !== undefined && kept.look === look && !changed(kept.watch)) return kept.holds;
  kept?.watch.disconnect();
  const holds = [part, ...part.querySelectorAll('*')].some((e) =>
    /auto|scroll/.test(getComputedStyle(e).overflowY),
  );
  const watch = new MutationObserver(() => undefined);
  watch.observe(part, { subtree: true, childList: true, attributes: true });
  watch.observe(document.documentElement, { attributes: true });
  scrollers.set(part, { holds, look, watch });
  return holds;
}

// Whether a part of a column takes the room the others leave (`flex-grow`). One that is or holds a box
// that scrolls by design keeps it: what that box holds is reached there, the screen need not shrink to it.
function grows(part: Element): part is HTMLElement {
  if (!(part instanceof HTMLElement) || part.parentElement === null) return false;
  const column = getComputedStyle(part.parentElement);
  if (!column.display.includes('flex') || !column.flexDirection.startsWith('column')) return false;
  if (!(parseFloat(getComputedStyle(part).flexGrow) > 0)) return false;
  // What scrolls inside a drawing box is contained by it.
  return part.hasAttribute('data-sk-draw') || !holdsScroller(part);
}

// Turns that growth off for a reading of the parts, and returns what puts it back: a part above
// another one is never at the box's edge, so its growth would count as content and the screen would
// take the whole box at every scale (Cases' organiser's stage over the direction bar, since v0.64.0).
// A least height of the part's own stays.
export function ungrow(parts: readonly Element[], box: HTMLElement): () => void {
  const { scrollTop } = box;
  const restores = parts.filter(grows).map((part) => override(part, GROWTH));
  return () => {
    for (const restore of restores) restore();
    // Shorter content may have moved a scrolled box.
    if (box.scrollTop !== scrollTop) box.scrollTop = scrollTop;
  };
}

// What a box's own height is judged by, per fitting: the box's CSS does not change with the scale.
const followed = new WeakMap<HTMLElement, boolean>();

// A new fitting judges the box anew (its CSS may have changed since).
export const forgetFollowed = (box: HTMLElement): void => void followed.delete(box);

// Whether the box's height is its content's (v0.66.3, BACKLOG 175): a box with no height of its own is
// as high as what it holds at every scale, so no scale is ever too large for it, and the fit read it as
// never fitting (the pixel kept back) and stood at the floor (Cases' phone stage). Found by giving it
// 2 px more padding for one layout, with its sizing border-box: a box whose height follows its content
// gets 2 px higher; one that has a height of its own (a grid row, a flex share, a `height`) does not.
export function heightFollowsContent(box: HTMLElement): boolean {
  const known = followed.get(box);
  if (known !== undefined) return known;
  const before = box.clientHeight;
  const padding = `calc(${getComputedStyle(box).paddingBottom} + 2px)`;
  const restore = override(box, [
    ['box-sizing', 'border-box'],
    ['padding-bottom', padding],
  ]);
  const grew = box.clientHeight - before >= 2;
  restore();
  followed.set(box, grew);
  return grew;
}
