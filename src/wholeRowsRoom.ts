/**
 * @file   src/wholeRowsRoom.ts
 * @brief  The room a cut would leave: the parts around give a little so that a row fits.
 *
 * Responsibility: `giveRoom(box, look)` runs before a box is cut to whole rows (./wholeRows). Where the next row
 *                 misses by less than the room a cut would free, the gaps around the list give that much (the
 *                 box's parent, the list's own; each at most half), then the block paddings of the box's
 *                 neighbours, then those of the frames around it up to the first that scrolls. Where they cannot, the room stays below the rows: a row keeps its own height
 *                 (the shown rows took the freed room, each the same share, until v0.66.11). All of it is inline style through
 *                 the CSSOM, taken back by `takeBack(box)` before every pass and lifted by `liftRoom(box)` while
 *                 the fit measures.
 * Depends on:     ./wholeRowsPlan
 * Used by:        ./wholeRows, ./wholeRowsCut, ./foldHeadings
 * Source:         new in the kit (v0.65.0, reworks v0.64.4's cut).
 */
import type { Row } from './wholeRowsPlan.js';

export interface Look {
  // What of the box's full height shows rows.
  readonly height: number;
  readonly rows: ReadonlyArray<Row & { readonly element: Element }>;
  readonly pinBottom: number;
}

type Change = readonly [element: HTMLElement, property: string, value: string];

// What each box has set, with what stood there before.
const changes = new WeakMap<HTMLElement, Change[]>();

// Sets `value` on `element`, to be taken back or lifted with what `box` has set.
export function set(box: HTMLElement, element: HTMLElement, property: string, value: string): void {
  const list = changes.get(box) ?? [];
  list.push([element, property, element.style.getPropertyValue(property)]);
  changes.set(box, list);
  element.style.setProperty(property, value);
}

const write = (element: HTMLElement, property: string, value: string): void => {
  if (value === '') element.style.removeProperty(property);
  else element.style.setProperty(property, value);
};

export function takeBack(box: HTMLElement): void {
  for (const [element, property, before] of [...(changes.get(box) ?? [])].reverse()) {
    write(element, property, before);
  }
  changes.delete(box);
}

// Takes it back for the moment; the returned function sets it again.
export function liftRoom(box: HTMLElement): () => void {
  const list = changes.get(box) ?? [];
  const now = list.map(
    ([element, property]) => [element, property, element.style.getPropertyValue(property)] as const,
  );
  for (const [element, property, before] of [...list].reverse()) write(element, property, before);
  return () => {
    for (const [element, property, value] of now) write(element, property, value);
  };
}

// The rows that show whole from the list's start, and the first that does not.
function split(look: Look): { shown: Look['rows']; next: Look['rows'][number] | undefined } {
  const view = look.height - look.pinBottom + 0.5;
  const rows = [...look.rows].sort((a, b) => a.top - b.top);
  return {
    shown: rows.filter((row) => row.bottom <= view),
    next: rows.find((r) => r.bottom > view),
  };
}

const px = (value: string): number => Number.parseFloat(value) || 0;

// Halves the row gaps of the box's column and of the lists that hold its rows.
function closeGaps(box: HTMLElement, look: Look): void {
  const lists = new Set(look.rows.map((row) => row.element.parentElement));
  for (const element of [box.parentElement, ...lists]) {
    if (element === null) continue;
    const gap = px(getComputedStyle(element).rowGap);
    if (gap > 0) set(box, element, 'row-gap', `${String(gap / 2)}px`);
  }
}

function halvePadding(box: HTMLElement, element: HTMLElement): void {
  const style = getComputedStyle(element);
  for (const side of ['padding-top', 'padding-bottom']) {
    const value = px(style.getPropertyValue(side));
    if (value > 0) set(box, element, side, `${String(value / 2)}px`);
  }
}

// Halves the block paddings of what stands beside the box.
function closePaddings(box: HTMLElement): void {
  for (const beside of box.parentElement?.children ?? []) {
    if (beside !== box && beside instanceof HTMLElement) halvePadding(box, beside);
  }
}

// Halves the block paddings of what stands around the box, up to the first that scrolls or the body.
function closeFrames(box: HTMLElement): void {
  for (let around = box.parentElement; around !== null; around = around.parentElement) {
    if (around === document.body) return;
    if (/auto|scroll/.test(getComputedStyle(around).overflowY)) return;
    halvePadding(box, around);
  }
}

// Whether the parts around can give the next row its room, and have. The box must go on scrolling:
// a box that stopped would take everything back and scroll again, without end.
function squeeze(box: HTMLElement, look: () => Look): void {
  const first = split(look());
  const wanted = first.shown.length;
  const fits = (): boolean =>
    split(look()).shown.length > wanted && box.scrollHeight > box.clientHeight + 1;
  closeGaps(box, look());
  if (fits()) return;
  closePaddings(box);
  if (fits()) return;
  closeFrames(box);
  if (fits()) return;
  takeBack(box);
}

export function giveRoom(box: HTMLElement, look: () => Look): void {
  const first = split(look());
  const { next } = first;
  if (next === undefined) return;
  const view = look().height - look().pinBottom;
  const freed = view - Math.max(0, ...first.shown.map((row) => row.bottom));
  // A row that misses by more than a cut frees is more than half out: the parts keep their room, and the rows keep
  // theirs (a row is never stretched to fill what is left under the last whole one, v0.66.11).
  if (next.bottom - view <= freed) squeeze(box, look);
}
