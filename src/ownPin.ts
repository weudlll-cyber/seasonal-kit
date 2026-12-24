/**
 * @file   src/ownPin.ts
 * @brief  The viewer's own row, pinned at a scrolling box's edge while it is out of sight (BACKLOG 157,
 *         owner decision of 2026-12-17).
 *
 * Responsibility: `watchOwnPin(box)`: the viewer's row in the box carries `data-sk-own`, and the game renders a
 *                 copy of it anywhere in the box (a child of it, or a table's row), `data-sk-own-pin="top"` or
 *                 `"bottom"`: the nearest scroll box answers for it, and only that box (v0.66.2). This writes
 *                 `data-sk-own-seen` on the box: "false" while the row would not show whole if there were no
 *                 copy, "true" while it would; and `data-sk-own-shown` on the copy while "false".
 *                 ../css/scroll-box.css shows the copy, stuck to that edge, only with it, so the row is never
 *                 there twice. A head pinned above the rows (a `position: sticky` element before the copy or
 *                 around it) covers the rows under it, and the copy stands below it (`--sk-own-pin-top`,
 *                 v0.66.2). The answer is read without the copy's own height, so showing it moves nothing that
 *                 decides it. It looks again after a scroll, a resize and new rows; the returned function
 *                 stops it and takes its marks off. Where the box does not scroll itself (a list that fits, on a phone)
 *                 the row is read against the scrolling kit box around it, whose edge and "More below" sign the row
 *                 must stand clear of, and the copy sticks in that box (since v0.67.2, K230: Bingo's phone standings
 *                 had the viewer's second line under the sign). A copy at the foot also tells the box how much it
 *                 covers (`--sk-own-pin-room`, since v0.67.5, K245): the rows beside its top edge are cut by it, and the
 *                 box's fade for what comes in at its foot reaches that far (../css/scroll-box.css).
 * Depends on:     nothing
 * Used by:        ./react/useOwnPin, ./react/ScrollBox, ./leastPin (`copiesOf`, `ownRowOf`, `SHOWN`)
 * Source:         Bingo apps/web/src/components/useOwnRowPinned.ts and Mini Games
 *                 packages/ui/src/useOwnPin.ts (2026-12-17), one kit part for both.
 */

const SEEN = 'data-sk-own-seen';
export const SHOWN = 'data-sk-own-shown';
const OFFSET = '--sk-own-pin-top';
const ROOM = '--sk-own-pin-room';
// The rounding of a layout.
const SLACK = 1;

// The nearest scroll box answers: not a box for what stands in another box inside it.
function mine(box: HTMLElement, el: Element): boolean {
  const near = el.closest('.sk-scroll-box');
  return near === null || near === box || !box.contains(near);
}

const find = (box: HTMLElement, selector: string): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(selector)].filter((el) => mine(box, el));

// The copies the box answers for, and the viewer's own row among its rows (not inside a copy).
export const copiesOf = (box: HTMLElement): HTMLElement[] => find(box, '[data-sk-own-pin]');
export const ownRowOf = (box: HTMLElement): HTMLElement | undefined =>
  find(box, '[data-sk-own]').find((row) => row.closest('[data-sk-own-pin]') === null);

// How far down the box a pinned element reaches; 0 for one that is not pinned at the top.
function reach(el: Element): number {
  const style = getComputedStyle(el);
  const top = parseFloat(style.top);
  if (style.position !== 'sticky' || Number.isNaN(top)) return 0;
  return top + el.getBoundingClientRect().height;
}

// What a pinned head takes of the box: one before the copy (the copy stands below it), one around it.
function headOf(box: HTMLElement, pin: HTMLElement): { before: number; around: number } {
  let before = 0;
  let around = 0;
  for (let el: Element | null = pin; el !== null && el !== box; el = el.parentElement) {
    for (let s = el.previousElementSibling; s !== null; s = s.previousElementSibling) {
      before = Math.max(before, reach(s));
    }
    if (el !== pin) around = Math.max(around, reach(el) - pin.getBoundingClientRect().height);
  }
  return { before, around };
}

// The height of the sign the box draws over its bottom edge, in px (../css/scroll-box.css registers the length).
const signOf = (box: HTMLElement): number =>
  Number.parseFloat(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')) || 0;

// The box the row is read against (v0.67.2, K230): the box itself where it scrolls. A list that fits (the phone's
// standings, where the screen's own box scrolls instead) is no scroller: the copy sticks in the nearest kit box
// around it that scrolls (../css/scroll-box.css lets it, `overflow-y: visible` on the list), and that box's edge and
// sign are what the row must stand clear of. The page itself is not one (its scroll is the window's).
function scrollerOf(box: HTMLElement): HTMLElement {
  if (box.dataset['skScrolls'] !== 'false') return box;
  const root = box.ownerDocument.documentElement;
  for (
    let el = box.parentElement?.closest<HTMLElement>('.sk-scroll-box');
    el != null && el !== root;
    el = el.parentElement?.closest<HTMLElement>('.sk-scroll-box')
  ) {
    if (el.dataset['skScrolls'] === 'true') return el;
  }
  return box;
}

// Whether the row shows whole without the copy; null where the box holds no row or no copy.
function seenIn(box: HTMLElement, pin: HTMLElement | undefined): boolean | null {
  const own = ownRowOf(box);
  if (pin === undefined || own === undefined) return null;
  const copy = pin.getBoundingClientRect().height;
  const above = pin.dataset['skOwnPin'] === 'bottom' ? 0 : copy;
  const head = headOf(box, pin);
  if (head.before > 0) pin.style.setProperty(OFFSET, `${String(head.before)}px`);
  else pin.style.removeProperty(OFFSET);
  const scroller = scrollerOf(box);
  const inner = scroller.getBoundingClientRect().top + scroller.clientTop;
  const row = own.getBoundingClientRect();
  // Where the row lies in the content without the copy.
  const top = row.top - inner + scroller.scrollTop - above;
  // How far it can have scrolled: the content without the copy.
  const scrolled = Math.min(
    scroller.scrollTop,
    Math.max(0, scroller.scrollHeight - copy - scroller.clientHeight),
  );
  // While more lies below, the sign is drawn over the box's last rows (v0.67.0): a row there is under it, not in sight.
  const sign =
    scrolled + scroller.clientHeight < scroller.scrollHeight - copy - SLACK ? signOf(scroller) : 0;
  const view = scroller.clientHeight - sign;
  const y = top - scrolled;
  const covered = Math.max(head.before, head.around);
  return y >= covered - SLACK && y + row.height <= view + SLACK;
}

// How much of the scrolling box's foot a shown copy there covers (v0.67.5, K245): a row cut by the copy's top edge
// is a half row like one cut by the sign, so the fade of what comes in at the foot reaches over the copy as well.
function coverOf(scroller: HTMLElement, pin: HTMLElement | undefined, shown: boolean): void {
  const room =
    shown && pin?.dataset['skOwnPin'] === 'bottom' ? pin.getBoundingClientRect().height : 0;
  if (room > 0) scroller.style.setProperty(ROOM, `${String(room)}px`);
  else scroller.style.removeProperty(ROOM);
}

// Writes the answer on the box and on the copy.
function mark(box: HTMLElement): void {
  const [pin] = find(box, '[data-sk-own-pin]');
  const seen = seenIn(box, pin);
  if (seen === null) box.removeAttribute(SEEN);
  else if (box.getAttribute(SEEN) !== String(seen)) box.setAttribute(SEEN, String(seen));
  pin?.toggleAttribute(SHOWN, seen === false);
  coverOf(scrollerOf(box), pin, seen === false);
}

export function watchOwnPin(box: HTMLElement): () => void {
  let frame = 0;
  const update = (): void => {
    frame = 0;
    mark(box);
  };
  // One pass per frame, whatever called for it.
  const soon = (): void => {
    if (frame === 0) frame = requestAnimationFrame(update);
  };
  update();
  // A scroll does not bubble: the box's own, and the scroll of a box around it the copy may stick in
  // (`scrollerOf`), are heard on the document, in the capture phase.
  const onScroll = (event: Event): void => {
    if (event.target instanceof Node && event.target.contains(box)) soon();
  };
  box.ownerDocument.addEventListener('scroll', onScroll, { capture: true, passive: true });
  const rows = new MutationObserver(soon);
  rows.observe(box, { childList: true, subtree: true, characterData: true });
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
  size?.observe(box);
  for (
    let el = box.parentElement?.closest('.sk-scroll-box');
    el != null;
    el = el.parentElement?.closest('.sk-scroll-box')
  ) {
    size?.observe(el);
  }
  return () => {
    cancelAnimationFrame(frame);
    box.ownerDocument.removeEventListener('scroll', onScroll, { capture: true });
    rows.disconnect();
    size?.disconnect();
    box.removeAttribute(SEEN);
    scrollerOf(box).style.removeProperty(ROOM);
    for (const pin of find(box, '[data-sk-own-pin]')) {
      pin.removeAttribute(SHOWN);
      pin.style.removeProperty(OFFSET);
    }
  };
}
