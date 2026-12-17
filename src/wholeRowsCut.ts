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
 *                 `holdBack(box, rows)` hides the rows a cut will take away and changes no size, for a
 *                 size observer's delivery; `unhold` shows them again, and `release` does too.
 * Depends on:     ./wholeRowsRoom
 * Used by:        ./wholeRows, ./fitMeasure
 * Source:         new in the kit.
 */

import { liftRoom, takeBack } from './wholeRowsRoom.js';

const CUT = '--sk-scroll-cut';

// The box's own inline `max-height` from before the cut.
const cutBefore = new WeakMap<HTMLElement, string>();

export const cutOf = (box: HTMLElement): number =>
  Number.parseFloat(box.style.getPropertyValue(CUT)) || 0;

export function setCut(box: HTMLElement, cut: number, full: number): void {
  if (cut === 0) return;
  cutBefore.set(box, box.style.maxHeight);
  box.style.setProperty(CUT, `${String(cut)}px`);
  box.style.maxHeight = `${String(full - cut)}px`;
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
  box.style.maxHeight = before;
  box.style.removeProperty(CUT);
}

export function release(box: HTMLElement): void {
  unhold(box);
  takeBack(box);
  uncut(box);
}

export function liftCuts(root: HTMLElement, box: HTMLElement): () => void {
  const lifted: Array<readonly [HTMLElement, string]> = [];
  const room: Array<() => void> = [];
  for (const each of new Set([box, ...box.querySelectorAll<HTMLElement>('.sk-scroll-box'), root])) {
    room.push(liftRoom(each));
    const before = cutBefore.get(each);
    if (before === undefined) continue;
    lifted.push([each, each.style.maxHeight]);
    each.style.maxHeight = before;
  }
  return () => {
    for (const [each, height] of lifted) each.style.maxHeight = height;
    for (const again of room) again();
  };
}
