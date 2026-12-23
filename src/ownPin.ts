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
 *                 stops it and takes its marks off.
 * Depends on:     nothing
 * Used by:        ./react/useOwnPin, ./react/ScrollBox, ./leastPin (`copiesOf`, `ownRowOf`, `SHOWN`)
 * Source:         Bingo apps/web/src/components/useOwnRowPinned.ts and Mini Games
 *                 packages/ui/src/useOwnPin.ts (2026-12-17), one kit part for both.
 */

const SEEN = 'data-sk-own-seen';
export const SHOWN = 'data-sk-own-shown';
const OFFSET = '--sk-own-pin-top';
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

// Whether the row shows whole without the copy; null where the box holds no row or no copy.
function seenIn(box: HTMLElement, pin: HTMLElement | undefined): boolean | null {
  const own = ownRowOf(box);
  if (pin === undefined || own === undefined) return null;
  const copy = pin.getBoundingClientRect().height;
  const above = pin.dataset['skOwnPin'] === 'bottom' ? 0 : copy;
  const head = headOf(box, pin);
  if (head.before > 0) pin.style.setProperty(OFFSET, `${String(head.before)}px`);
  else pin.style.removeProperty(OFFSET);
  const inner = box.getBoundingClientRect().top + box.clientTop;
  const row = own.getBoundingClientRect();
  // Where the row lies in the content without the copy.
  const top = row.top - inner + box.scrollTop - above;
  // How far it can have scrolled: the content without the copy.
  const scrolled = Math.min(box.scrollTop, Math.max(0, box.scrollHeight - copy - box.clientHeight));
  // While more lies below, the sign is drawn over the box's last rows (v0.67.0): a row there is under it, not in sight.
  const sign = scrolled + box.clientHeight < box.scrollHeight - copy - SLACK ? signOf(box) : 0;
  const view = box.clientHeight - sign;
  const y = top - scrolled;
  const covered = Math.max(head.before, head.around);
  return y >= covered - SLACK && y + row.height <= view + SLACK;
}

// Writes the answer on the box and on the copy.
function mark(box: HTMLElement): void {
  const [pin] = find(box, '[data-sk-own-pin]');
  const seen = seenIn(box, pin);
  if (seen === null) box.removeAttribute(SEEN);
  else if (box.getAttribute(SEEN) !== String(seen)) box.setAttribute(SEEN, String(seen));
  pin?.toggleAttribute(SHOWN, seen === false);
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
  box.addEventListener('scroll', soon, { passive: true });
  const rows = new MutationObserver(soon);
  rows.observe(box, { childList: true, subtree: true, characterData: true });
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(soon);
  size?.observe(box);
  return () => {
    cancelAnimationFrame(frame);
    box.removeEventListener('scroll', soon);
    rows.disconnect();
    size?.disconnect();
    box.removeAttribute(SEEN);
    for (const pin of find(box, '[data-sk-own-pin]')) {
      pin.removeAttribute(SHOWN);
      pin.style.removeProperty(OFFSET);
    }
  };
}
