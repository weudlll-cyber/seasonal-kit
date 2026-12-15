/**
 * @file   src/react/resultFloors.ts
 * @brief  Whether the result's least heights alone are over the box it scrolls in (v0.64.2).
 *
 * Responsibility: `floorsOver(part, room)` says, for the result's first part in a column (a phone), whether the
 *                 head, the reveal's floor, the placings' floor, the gaps and the padding add up to more than
 *                 `room`, the box the part was given (./useResultBox): then the part grows to them and the
 *                 result scrolls as a page, and the reveal must show whole (css/frames.css, `data-sk-floors-over`)
 *                 instead of scrolling in a box of its own inside it, with a second "More below". It adds
 *                 up figures that do not depend on which of the two layouts the part is in (the head, the
 *                 two floors, the gaps), so the answer cannot switch back and forth with its own effect.
 *                 `--sk-reveal-floor` and `--sk-places-floor` are lengths the stylesheet registers, so they
 *                 read in px.
 * Used by:        ./useResultBox
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15).
 */

const px = (value: string): number => Number.parseFloat(value) || 0;

export function floorsOver(part: HTMLElement, room: number): boolean {
  const head = part.querySelector(':scope > .sk-result-head');
  if (head === null || part.querySelector(':scope > .sk-result-reveal') === null) return false;
  const style = getComputedStyle(part);
  const floors =
    px(style.getPropertyValue('--sk-reveal-floor')) +
    px(style.getPropertyValue('--sk-places-floor'));
  const frame =
    px(style.paddingTop) +
    px(style.paddingBottom) +
    px(style.borderTopWidth) +
    px(style.borderBottomWidth);
  const gaps = 2 * px(style.rowGap);
  return head.getBoundingClientRect().height + floors + gaps + frame > room + 1;
}
