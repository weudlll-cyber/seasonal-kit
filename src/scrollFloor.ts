/**
 * @file   src/scrollFloor.ts
 * @brief  Which scrolling box takes the kit's least height (v0.63.0, BACKLOG 165).
 *
 * Responsibility: `keepFloor(box, overflows)` sets `data-sk-floor` where ../css/scroll-box.css is to
 *                 keep a box at one row above its strip: only a box with no least height of its own
 *                 (none, or 0, as a flex layout often writes it), so a game's larger floor is never
 *                 replaced, and only where the box still scrolls at that height, so content shorter
 *                 than a row cannot switch it on and off. `floorIsOff(box)` says, inside a size
 *                 observer's delivery, whether the mark no longer fits the box. Used by ./scrollMore.
 * Depends on:     nothing
 * Source:         new in the kit.
 */

// The box's own least height, read without the kit's rule. Style only: nothing is laid out while
// the mark is off, so no scroll position around the box can move.
function hasNoFloor(box: HTMLElement): boolean {
  const kept = box.dataset['skFloor'];
  delete box.dataset['skFloor'];
  const own = getComputedStyle(box).minHeight;
  if (kept !== undefined) box.dataset['skFloor'] = kept;
  return own === '' || own === 'auto' || Number.parseFloat(own) === 0;
}

// The box could take the floor and has not, or has it though it now has one of its own (a rule
// that applies since a resize): looked at again outside the delivery.
export const floorIsOff = (box: HTMLElement): boolean =>
  hasNoFloor(box) === (box.dataset['skFloor'] === undefined);

export function keepFloor(box: HTMLElement, overflows: () => boolean): void {
  if (!hasNoFloor(box)) {
    delete box.dataset['skFloor'];
    return;
  }
  box.dataset['skFloor'] = 'true';
  if (!overflows()) delete box.dataset['skFloor'];
}
