/**
 * @file   src/leastRows.ts
 * @brief  A list's least height in whole rows: its chrome, its first rows and, where the box goes on, the strip
 *         (v0.65.0; anything past them, v0.66.5).
 *
 * Responsibility: `watchLeastRows(part, rows)` keeps `part`'s `min-height` at what shows the first `rows`
 *                 lines of its list whole: the part's height around its scroll box (`.sk-scroll-box`, or the
 *                 part itself), those lines as they are (cards side by side are one line; a line of two
 *                 lines of text is as high as it is; heading rows count with what they head, not as lines)
 *                 and, where the box goes on past them (more rows, or a line, a note, a team line: v0.66.5), the "More below" strip. Measured from the rows, without what
 *                 the fold set (./foldRoom). The fit reads it as any least height. It measures again after
 *                 a resize, new content and a fit, in the next frame, and puts the part's own `min-height`
 *                 back when stopped. Fewer rows give the height of those there are. It also writes what
 *                 the first line alone takes, which a screen over at its fit floor gives way to
 *                 (./fitScroll `stepLeast`, v0.66.2). The fit asks for both again at every scale it
 *                 reads (./fitMeasure), so it never judges a scale by another's px, and a least height
 *                 that grew with new content is fitted again (v0.66.2: a list filled after the fit left
 *                 the screen over its box). A scroll asks for no fit, and a sticky row is no row to
 *                 count: it stands where the box is scrolled to. Where the viewer's own row lies past the
 *                 counted lines, the room of its pinned copy is counted once; the copy is hidden while
 *                 the rows are read, so the height is the same whether it shows or not (./leastPin,
 *                 v0.66.7). Where a panel above the part cuts for good and its slot is smaller than the least
 *                 (Mind Games' round log, 99 px in 23 px), the part's `min-height` takes the slot instead,
 *                 so the box is as high as its room and shows its strip (v0.66.11, K207).
 * Depends on:     ./fitClip, ./fitScroll, ./foldRoom, ./leastPin, ./refit
 * Used by:        ./react/useLeastRows, ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), one kit part for both.
 */
import { clippedBy } from './fitClip.js';
import { GIVEN, LEAST, LEAST_ASK, LEAST_FIRST } from './fitScroll.js';
import { withCopyHidden, type Pin } from './leastPin.js';
import { afterFit, DRAW_EVENT } from './refit.js';
import { liftRoom } from './foldRoom.js';
import { px } from './px.js';

const ROWS = '[data-sk-row], li, tbody tr, [role="row"]';

// The list's rows that count: no head rows, no row inside a row, no pinned one.
const rowsOf = (box: Element): HTMLElement[] =>
  [...box.querySelectorAll<HTMLElement>(ROWS)].filter(
    (row) =>
      row.parentElement?.closest(ROWS) == null &&
      row.closest('thead') === null &&
      row.dataset['skRow'] !== 'head' &&
      getComputedStyle(row).position !== 'sticky',
  );

// Whether anything but a counted row goes on past `end` (a viewport y): a line after the rows, a note, a
// team line. Such content makes the box scroll, so the strip belongs to the least height (v0.66.5). What
// lies inside a row, around the counted rows (their wrapper's padding), out of flow or pinned is no content.
function goesOn(box: HTMLElement, rows: readonly HTMLElement[], end: number): boolean {
  return [...box.querySelectorAll<HTMLElement>('*')].some((el) => {
    if (el.getBoundingClientRect().bottom <= end + 1 || el.getBoundingClientRect().height <= 0)
      return false;
    if (el.closest(ROWS) !== null || rows.some((row) => el.contains(row))) return false;
    const style = getComputedStyle(el);
    return style.position === 'static' || style.position === 'relative';
  });
}

const linesOf = (rects: readonly DOMRect[]): number[] =>
  [...new Set(rects.map((rect) => Math.round(rect.top)))].sort((a, b) => a - b);

interface Laid {
  readonly row: HTMLElement;
  readonly rect: DOMRect;
}

// The rows the least height counts, and what the viewer's own row adds to it (v0.67.4, K240). The own row is counted
// once, by its copy's room, wherever it stands: the lines counted are the others' and the row's height is taken out
// of the span where it lies inside it. Standing among the counted lines it was counted twice (as a row and as the
// copy's room that v0.67.1 added), and past them once: two tied players swapping places moved the least height by the
// row's height and the fit flipped (Mini Games' seasonal-target-next-round at 1279 x 663: 0.88 with the host's row
// first, 1.04 with it third; its row is three lines high, the others one). A row beside another on a line (cards) is
// part of that line and stays counted; a list of the own row alone has no copy to show.
function countedOf(
  laid: readonly Laid[],
  pin: Pin,
): { rects: DOMRect[]; apart: DOMRect | undefined; copy: number } {
  const mine = pin.room > 0 ? laid.find(({ row }) => row === pin.own) : undefined;
  const others = laid.filter((one) => one !== mine);
  const beside =
    mine !== undefined &&
    others.some(({ rect }) => Math.round(rect.top) === Math.round(mine.rect.top));
  const apart = mine !== undefined && !beside && others.length > 0 ? mine.rect : undefined;
  const alone = mine !== undefined && others.length === 0;
  return {
    rects: (apart === undefined ? laid : others).map(({ rect }) => rect),
    apart,
    copy: pin.own === undefined || alone ? 0 : pin.room,
  };
}

// The least height, in px; null without a row laid out. The own row's copy is hidden (./leastPin).
function leastOf(part: HTMLElement, box: HTMLElement, rows: number, pin: Pin): number | null {
  const laid = rowsOf(box)
    .map((row) => ({ row, rect: row.getBoundingClientRect() }))
    .filter(({ rect }) => rect.height > 0);
  const { rects, apart, copy } = countedOf(laid, pin);
  const lines = linesOf(rects);
  const last = lines[Math.min(rows, lines.length) - 1];
  if (last === undefined) return null;
  const end = Math.max(...rects.filter((r) => Math.round(r.top) <= last).map((r) => r.bottom));
  // Where the own row lies inside the span, what it takes out is its pitch: its height and the gap to the line under it.
  const under =
    apart === undefined ? undefined : lines.find((top) => top >= Math.round(apart.bottom) - 1);
  const inside =
    apart === undefined || apart.bottom > end + 1 ? 0 : (under ?? apart.bottom) - apart.top;
  const shown = end - box.getBoundingClientRect().top + box.scrollTop - inside;
  const more = linesOf(laid.map(({ rect }) => rect)).length > rows || goesOn(box, rowsOf(box), end);
  const strip = more ? px(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')) : 0;
  return Math.ceil(part.offsetHeight - box.offsetHeight + shown + strip + copy);
}

// Writes the two heights on the part and the one in force as its least; true where the full one grew.
function write(part: HTMLElement, least: number, first: number): boolean {
  const grew = least > px(part.getAttribute(LEAST) ?? '') + 1;
  part.setAttribute(LEAST, String(least));
  part.setAttribute(LEAST_FIRST, String(first));
  part.style.minHeight = `${String(part.hasAttribute(GIVEN) ? first : least)}px`;
  capToSlot(part);
  return grew;
}

// A least height stands out of a panel that cuts it for good, in a slot a game's layout made smaller than the
// least (Mind Games' round log: 99 px in a slot of 23 px, its first row half cut, no sign): the part takes
// the slot, so its box is as high as the room it has and shows its strip (v0.66.11, K207). Measured with the
// least written, so a panel that grows with it is not capped; the written attributes stay the full least.
function capToSlot(part: HTMLElement): void {
  const out = clippedBy(part, part.getBoundingClientRect().bottom, document.documentElement, true);
  if (out > 0) part.style.minHeight = `${String(Math.max(0, part.offsetHeight - out))}px`;
}

export function watchLeastRows(part: HTMLElement, rows: number): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const before = part.style.minHeight;
  let frame = 0;
  // New content since the last measure: only then is a grown least height the fit's business.
  let filled = true;
  const boxOf = (): HTMLElement =>
    part.matches('.sk-scroll-box')
      ? part
      : (part.querySelector<HTMLElement>('.sk-scroll-box') ?? part);
  // True where the least height grew.
  const take = (): boolean => {
    const box = boxOf();
    // A measure leaves the box where it found it (v0.66.8): without the rows' room and the pinned copy
    // the content is shorter, and a box scrolled to its end is pulled up by the browser, as a user's
    // scroll to the end was undone by the note "More below" coming and going.
    const at = box.scrollTop;
    part.style.minHeight = before;
    const again = liftRoom(box);
    const [least, first] = withCopyHidden(
      box,
      (pin) => [leastOf(part, box, rows, pin), leastOf(part, box, 1, pin)] as const,
    );
    again();
    const grew = least !== null && first !== null && write(part, least, first);
    // After the write, when the box is as tall as it was: put back while it was taller (Mini Games'
    // ranking: 83 px for 65 while its least height was lifted) the position is cut to what that allowed.
    if (box.scrollTop !== at) box.scrollTop = at;
    return grew;
  };
  const measure = (): void => {
    frame = 0;
    // What the fit listens for (./fit): a least height is no size or content it would hear of.
    if (take() && filled) part.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
    filled = false;
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(measure);
  };
  part.addEventListener(LEAST_ASK, take);
  measure();
  const size = new ResizeObserver(later);
  size.observe(part);
  for (const child of boxOf().children) size.observe(child);
  const content = new MutationObserver(() => {
    filled = true;
    later();
  });
  content.observe(part, { childList: true, subtree: true, characterData: true });
  const unfit = afterFit(part, later);
  return () => {
    cancelAnimationFrame(frame);
    part.removeEventListener(LEAST_ASK, take);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
    for (const name of [LEAST, LEAST_FIRST, GIVEN]) part.removeAttribute(name);
  };
}
