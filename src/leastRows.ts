/**
 * @file   src/leastRows.ts
 * @brief  A list's least height in whole rows, as a `min-height` only (prototype "simple fit").
 *
 * Responsibility: `watchLeastRows(part, rows)` keeps `part`'s `min-height` at what shows the first `rows` lines of
 *                 its list: the part's height around its scroll box (`.sk-scroll-box`, or the part itself) plus those
 *                 lines as they are (cards side by side are one line; a line of two lines of text is as high as it is;
 *                 heading rows count with what they head, not as lines; a sticky row, the viewer's own, is no row to
 *                 count, and where it is held at the box's edge its room comes on top: three rows of the others and
 *                 the held own row, K261 of 2026-12-26). Fewer rows give the height of those there are.
 *                 `shownEnd(box, rows, selector)` is that reading, where the lines end in the box, and the placings'
 *                 floor (./react/useLeastRows) takes it too. It measures again after a resize, new
 *                 content, a font and at every scale the fit reads (`renewLeast`, ./fitMeasure: every part of a screen
 *                 in steps that only read or only write, each over all parts (where the boxes are scrolled, all set
 *                 back, all read, all set, the scroll put back), so the screen is laid out three times however many
 *                 lists it has), and puts the part's own `min-height` back when stopped. Nothing else: no strip, no pinned copy, no give-way step.
 * Depends on:     ./fitScroll, ./placingRows (the rows' selector), ./px, ./refit
 * Used by:        ./react/useLeastRows (also the placings' floor), ./react/ScrollBox
 * Source:         Seasonal Cases packages/ui/src/pending/useLeastRows.ts and Mini Games
 *                 packages/ui/src/useRowsFloor.ts (2026-12-17), reduced.
 */
import { READING, scrollOf, trackScroll } from './fitScroll.js';
import { PLACING_ROWS } from './placingRows.js';
import { px } from './px.js';
import { styleOver } from './styleOver.js';
import { afterFit, DRAW_EVENT, FIT_PENDING } from './refit.js';

// The least height in px a part was last given, as a mark: the fit reads it to see whether a list's least grew.
const LEAST = 'data-sk-least';
// A growth of the least height below this is noise (a rounding), not a change the fit must hear of.
const NOISE_PX = 1;

// The viewer's own row: held at the box's edge (css/scroll-box.css), it is no row to count among the first lines.
const OWN = '[data-sk-own]';

// Whether a row counts: not the viewer's own, no head row, no row inside a row, no sticky one. The cheap tests first:
// the style is read only of a row that is laid out.
const counts = (row: HTMLElement, selector: string): boolean =>
  !row.hasAttribute('data-sk-own') &&
  row.parentElement?.closest(selector) == null &&
  row.closest('thead') === null &&
  row.dataset['skRow'] !== 'head' &&
  getComputedStyle(row).position !== 'sticky';

// The first `rows` lines of the list's rows, read in order and no further: a list of 400 tiles is read down to the
// first row past the lines wanted (K260; the whole list was read at every scale the fit tried, and a board of 400
// tiles held the main thread for seconds). Rows that are not laid out are left out.
function firstLines(box: Element, rows: number, selector: string): HTMLElement[] {
  const found: HTMLElement[] = [];
  const tops = new Set<number>();
  for (const row of box.querySelectorAll<HTMLElement>(selector)) {
    const rect = row.getBoundingClientRect();
    if (rect.height <= 0 || !counts(row, selector)) continue;
    // A row on a line below the last wanted one ends the reading.
    if (tops.size >= rows && !tops.has(Math.round(rect.top))) break;
    tops.add(Math.round(rect.top));
    found.push(row);
  }
  return found;
}

// The room the viewer's own row takes where it is held at the box's edge: its height and the gap the rows keep. None
// where the row stands among the lines read (its place is then in them) or is not shown. It stands among them where it
// comes before the last row read in the document, or where it is on the very line of a row read (K278; a grid filled by
// columns has the own row after the last row read in the document, on a line of the lines read, and the room was
// counted twice). Where it stands on the page is no sign by itself: a sticky row held at the box's edge is drawn at the
// edge, inside the box's height, whatever its place in the flow.
function ownRoom(box: Element, found: readonly HTMLElement[], rects: readonly DOMRect[]): number {
  const own = box.querySelector<HTMLElement>(OWN);
  const last = found.at(-1);
  if (own === null || last === undefined) return 0;
  const at = own.getBoundingClientRect();
  if (at.height <= 0) return 0;
  const before = (last.compareDocumentPosition(own) & Node.DOCUMENT_POSITION_PRECEDING) !== 0;
  const online = rects.some((rect) => Math.round(rect.top) === Math.round(at.top));
  if (before || online) return 0;
  const [first, second] = rects;
  const gap =
    first !== undefined && second !== undefined ? Math.max(0, second.top - first.bottom) : 0;
  return at.height + gap;
}

/**
 * Where the first `rows` lines of the box's rows end, in px from the top edge of the box's content, with the room of the
 * viewer's own row where it is held (K261, owner decision of 2026-12-26: three rows of the others and the held own row,
 * so four are reserved when there is one). Cards side by side are one line; a head row is no line. The one reading
 * behind a list's least height (`watchLeastRows` here) and the placings' floor (`usePlacingsFloor`). Null without a row
 * laid out. `selector` names the rows (a game's own for the placings).
 */
export function shownEnd(box: HTMLElement, rows: number, selector = PLACING_ROWS): number | null {
  const found = firstLines(box, rows, selector);
  if (found.length === 0) return null;
  // The reading stops at the first row past the lines wanted, so every row found is in them.
  const rects = found.map((row) => row.getBoundingClientRect());
  const end = Math.max(...rects.map((rect) => rect.bottom));
  return end - box.getBoundingClientRect().top + box.scrollTop + ownRoom(box, found, rects);
}

// The least height, in px; null without a row laid out. The part's chrome (its height around the box) is read in the unit
// the rows are read in, the layout's own, fractions kept (K342): `offsetHeight` is a whole number, so the chrome came
// out a pixel more or less by where the part's own height fell between two pixels, and that height follows the least
// heights of the parts around it (a row of panels stretched to one height): a least height that moved the next one by
// a pixel and was moved by it in turn. Fractions in, one rounding out, and the least depends only on what the part holds.
function leastOf(part: HTMLElement, box: HTMLElement, rows: number): number | null {
  const shown = shownEnd(box, rows);
  if (shown === null) return null;
  const chrome = part.getBoundingClientRect().height - box.getBoundingClientRect().height;
  return Math.ceil(chrome + shown);
}

// The steps of one measure of a part, each of them reads or writes only, so many parts can take each step together: save
// where the box is scrolled, put the part's own height back, read the lines, set the least height, put the scroll back.
interface Steps {
  readonly save: () => void;
  readonly reset: () => void;
  readonly read: () => number | null;
  // True where the least height grew.
  readonly apply: (least: number | null) => boolean;
  readonly restore: () => void;
}

// The parts being watched: the fit renews them all at once, so many lists cost three layouts, not three each.
const watched = new Map<HTMLElement, Steps>();

// One measure of every step by itself over all parts: reads together, writes together, so a layout is forced once per
// step and not once per part (a read after a write lays the screen out again: 400 tiles, ten milliseconds each).
function renew(steps: readonly Steps[]): boolean[] {
  for (const step of steps) step.save();
  for (const step of steps) step.reset();
  const read = steps.map((step) => step.read());
  const grew = steps.map((step, i) => step.apply(read[i] ?? null));
  for (const step of steps) step.restore();
  return grew;
}

// Renews the least height of every watched part in the root, at the scale the fit is reading.
export function renewLeast(root: Element): void {
  renew([...watched].filter(([part]) => root.contains(part)).map(([, steps]) => steps));
}

// The steps of a part: it leaves the box where it found it, and the fit's reading of the lists as it was: the part
// around the box is taken as it stands with the box filling what it leaves (a list read at no height would count the
// part's stretch as its own chrome).
function stepsOf(part: HTMLElement, rows: number, boxOf: () => HTMLElement, before: string): Steps {
  let at = 0;
  let reading: [Element, string] | null = null;
  let flow: (() => void) | null = null;
  return {
    save: () => {
      at = scrollOf(boxOf());
      const held = part.closest(`[${READING}]`);
      reading = held === null ? null : [held, held.getAttribute(READING) ?? ''];
    },
    reset: () => {
      reading?.[0].removeAttribute(READING);
      part.style.minHeight = before;
      // The viewer's own row is read where it lies in the flow: held at an edge (sticky) it is drawn inside the box, and
      // where it is drawn says nothing of the line it belongs to (K278).
      const own = boxOf().querySelector<HTMLElement>(OWN);
      flow = own === null ? null : styleOver(own, [['position', 'static']]);
    },
    read: () => leastOf(part, boxOf(), rows),
    apply: (least) => {
      flow?.();
      flow = null;
      if (reading !== null) reading[0].setAttribute(READING, reading[1]);
      if (least === null) return false;
      const grew = least > px(part.getAttribute(LEAST) ?? '0') + NOISE_PX;
      part.setAttribute(LEAST, String(least));
      part.style.minHeight = `${String(least)}px`;
      return grew;
    },
    // A box at its start stays there whatever its height: only a scrolled one is looked at (a read after the writes).
    restore: () => {
      const box = boxOf();
      if (at > 0 && box.scrollTop !== at) box.scrollTop = at;
    },
  };
}

export function watchLeastRows(part: HTMLElement, rows: number): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const before = part.style.minHeight;
  let frame = 0;
  const boxOf = (): HTMLElement =>
    part.matches('.sk-scroll-box')
      ? part
      : (part.querySelector<HTMLElement>('.sk-scroll-box') ?? part);
  const steps = stepsOf(part, rows, boxOf, before);
  const take = (): boolean => renew([steps])[0] === true;
  const measure = (): void => {
    frame = 0;
    // What the fit listens for (./fit): a least height is no size or content it would hear of. The fit marks itself
    // pending by that call before this mark goes, so the signal has no gap (K281).
    if (take()) part.dispatchEvent(new Event(DRAW_EVENT, { bubbles: true }));
    part.removeAttribute(FIT_PENDING);
  };
  const later = (): void => {
    if (frame !== 0) return;
    frame = requestAnimationFrame(measure);
    part.setAttribute(FIT_PENDING, '');
  };
  watched.set(part, steps);
  const untrack = trackScroll(boxOf());
  measure();
  const size = new ResizeObserver(later);
  size.observe(part);
  // The box, not each of its rows: a list of 400 tiles has 400 sizes that change with every scale the fit tries.
  size.observe(boxOf());
  const content = new MutationObserver(later);
  // The own row moving to another row is a change of the list too (an attribute the game sets).
  content.observe(part, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-sk-own'],
  });
  const unfit = afterFit(part, later);
  return () => {
    cancelAnimationFrame(frame);
    part.removeAttribute(FIT_PENDING);
    untrack();
    watched.delete(part);
    size.disconnect();
    content.disconnect();
    unfit();
    part.style.minHeight = before;
    part.removeAttribute(LEAST);
  };
}
