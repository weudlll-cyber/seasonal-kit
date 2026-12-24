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
export declare const SHOWN = "data-sk-own-shown";
export declare const copiesOf: (box: HTMLElement) => HTMLElement[];
export declare const ownRowOf: (box: HTMLElement) => HTMLElement | undefined;
export declare function watchOwnPin(box: HTMLElement): () => void;
