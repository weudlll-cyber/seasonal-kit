/**
 * @file   src/wholeRowsCut.ts
 * @brief  What a list box cut to whole rows is lower by, and how that is set, undone and lifted.
 *
 * Responsibility: `setCut(box, cut, full)` makes the box `full - cut` px high (its inline `max-height`;
 *                 `--sk-scroll-cut` says by how much, ./scrollMore reads it) and `release(box)` puts the
 *                 height the layout gives it back, a game's own inline `max-height` included. A cut box
 *                 is that much lower, so what stands below moves up (since v0.64.4). The fit must not
 *                 see that, or a screen would grow into the room, its rows with it, and be cut anew:
 *                 `liftCuts(root, box)` gives every cut box in them its full height while the fit
 *                 measures (./fitMeasure) and returns what puts the cuts back; what ./wholeRowsRoom set
 *                 is taken back and lifted with them.
 *                 Where lowering the box would move nothing (it is the last thing in a parent that keeps
 *                 its height), the box keeps its height instead and its sign's strip takes the cut, so the
 *                 sign stands at the parent's foot and no band is blank under it (v0.66.2).
 *                 `holdBack(box, rows)` hides the rows a cut will take away and changes no size, for a
 *                 size observer's delivery; `unhold` shows them again, and `release` does too.
 * Depends on:     ./wholeRowsRoom
 * Used by:        ./wholeRows, ./fitMeasure
 * Source:         new in the kit.
 */

import { liftRoom, takeBack } from './wholeRowsRoom.js';

const CUT = '--sk-scroll-cut';

// The box's own inline `max-height` and bottom border width from before the cut.
type Own = readonly [maxHeight: string, border: string];
const cutBefore = new WeakMap<HTMLElement, Own>();

const ownOf = ({ style }: HTMLElement): Own => [style.maxHeight, style.borderBottomWidth];

function put({ style }: HTMLElement, [maxHeight, border]: Own): void {
  style.maxHeight = maxHeight;
  style.borderBottomWidth = border;
}

export const cutOf = (box: HTMLElement): number =>
  Number.parseFloat(box.style.getPropertyValue(CUT)) || 0;

// The boxes whose sign's strip took the cut: they stand as high as before.
const inStrip = new WeakSet<HTMLElement>();

// How much lower than without its cut the box stands.
export const loweredOf = (box: HTMLElement): number => (inStrip.has(box) ? 0 : cutOf(box));

// The parent, where nothing after the box takes room in it (a text for screen readers only is out of
// the flow).
function endsParent(box: HTMLElement): HTMLElement | null {
  for (let next = box.nextElementSibling; next !== null; next = next.nextElementSibling) {
    if (!/^(absolute|fixed)$/.test(getComputedStyle(next).position)) {
      if (next.getClientRects().length > 0) return null;
    }
  }
  return box.parentElement;
}

export function setCut(box: HTMLElement, cut: number, full: number): void {
  if (cut === 0) return;
  const before = ownOf(box);
  // A box that keeps its first rows as a least height (./react/usePlacingsFloor) is sized by them:
  // its border stays as it is.
  const last = box.style.getPropertyValue('--sk-scroll-keep') === '' ? endsParent(box) : null;
  // 0 where nothing is laid out (a test's DOM): the box is lowered.
  const held = last?.offsetHeight ?? 0;
  const high = box.offsetHeight;
  const long = last?.scrollHeight;
  cutBefore.set(box, before);
  box.style.setProperty(CUT, `${String(cut)}px`);
  box.style.maxHeight = `${String(full - cut)}px`;
  // Lowering moved something where the parent, or what it scrolls, came out shorter. A box that did
  // not come down by the whole cut (its own least height holds it) has no room to give its sign.
  if (held === 0 || last?.offsetHeight !== held || last.scrollHeight !== long) return;
  if (box.offsetHeight > high - cut + 1) return;
  inStrip.add(box);
  box.style.maxHeight = before[0];
  box.style.borderBottomWidth = `calc(var(--sk-scroll-fade-height) + ${String(cut)}px)`;
}

// The rows each box holds back, with their own inline `visibility`.
const heldRows = new WeakMap<HTMLElement, ReadonlyArray<readonly [HTMLElement, string]>>();

export function holdBack(box: HTMLElement, rows: readonly Element[]): void {
  if (rows.length === 0) return;
  const hidden = rows.map((row) => {
    const { style } = row as HTMLElement;
    const before = style.visibility;
    style.visibility = 'hidden';
    return [row as HTMLElement, before] as const;
  });
  heldRows.set(box, hidden);
}

export function unhold(box: HTMLElement): void {
  for (const [row, before] of heldRows.get(box) ?? []) row.style.visibility = before;
  heldRows.delete(box);
}

// The cut alone; `release` also takes back the rows held and the room given.
export function uncut(box: HTMLElement): void {
  const before = cutBefore.get(box);
  if (before === undefined) return;
  cutBefore.delete(box);
  inStrip.delete(box);
  put(box, before);
  box.style.removeProperty(CUT);
}

export function release(box: HTMLElement): void {
  unhold(box);
  takeBack(box);
  uncut(box);
}

export function liftCuts(root: HTMLElement, box: HTMLElement): () => void {
  const lifted: Array<readonly [HTMLElement, Own]> = [];
  const room: Array<() => void> = [];
  for (const each of new Set([box, ...box.querySelectorAll<HTMLElement>('.sk-scroll-box'), root])) {
    room.push(liftRoom(each));
    const before = cutBefore.get(each);
    if (before === undefined) continue;
    lifted.push([each, ownOf(each)]);
    put(each, before);
  }
  return () => {
    for (const [each, own] of lifted) put(each, own);
    for (const again of room) again();
  };
}
