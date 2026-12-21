/**
 * @file   src/leastPin.ts
 * @brief  The pinned own row's share of a list's least height, the same whether its copy shows or not (v0.66.7).
 *
 * Responsibility: `withCopyHidden(box, read)` runs `read` (a measure of the list's rows) with the box's own-row
 *                 copies laid out as hidden, and hands it `room`, the height the top copy takes above the rows when
 *                 it shows, and the viewer's own row. The copy shows only while the row would be out of sight
 *                 (./ownPin), which depends on the box's height, which the least height sets: a least height
 *                 read from whatever the copy did at that moment flipped between two values every few frames
 *                 (Seasonal Target's standings: 111 and 152 px), and a fit that read it landed on either. Now a
 *                 measure never sees the copy, and counts its `room` where the own row lies past the counted
 *                 lines (there the box shows the copy: ../css/scroll-box.css), so the least height is a
 *                 function of the rows and the own row's place alone. The copies' marks are put back as they
 *                 were before the call returns; nothing is drawn in between.
 * Depends on:     ./ownPin
 * Used by:        ./leastRows
 * Source:         new in the kit (v0.66.7, K203).
 */
import { copiesOf, ownRowOf, SHOWN } from './ownPin.js';

export interface Pin {
  // The height a top copy takes above the rows when it shows; 0 without one.
  readonly room: number;
  // The viewer's own row; undefined without one.
  readonly own: HTMLElement | undefined;
}

export function withCopyHidden<T>(box: HTMLElement, read: (pin: Pin) => T): T {
  // A bottom copy stands after the rows: it moves none of them.
  const copies = copiesOf(box).filter((copy) => copy.dataset['skOwnPin'] !== 'bottom');
  const marks = copies.map((copy) => copy.hasAttribute(SHOWN));
  // Shown for a moment, for its height; the copy is `display: none` while it is not.
  for (const copy of copies) copy.setAttribute(SHOWN, '');
  const room = Math.max(0, ...copies.map((copy) => copy.getBoundingClientRect().height));
  for (const copy of copies) copy.removeAttribute(SHOWN);
  try {
    return read({ room, own: ownRowOf(box) });
  } finally {
    copies.forEach((copy, i) => copy.toggleAttribute(SHOWN, marks[i]));
  }
}
