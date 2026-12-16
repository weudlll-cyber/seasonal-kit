/**
 * @file   src/react/resultFloors.ts
 * @brief  The result's least heights, and whether they alone are over the box it scrolls in (v0.64.2).
 *
 * Responsibility: `floorsHeight(part)` adds up, for the result's first part in a column (a phone), the
 *                 head, the reveal's floor, the placings' floor, the gaps and the padding: the part's
 *                 least height. css/frames.css takes it as `min-height` (`--sk-first-min`, set by
 *                 ./useResultBox), because `min-height: min-content` on that grid is the head alone in
 *                 Firefox, and the rows' floors in Chromium and WebKit. `floorsOver(part, room)` says
 *                 whether it is more than `room`, the box the part was given (./useResultBox): then
 *                 the part grows to them and the result scrolls as a page, and the reveal must show
 *                 whole (css/frames.css, `data-sk-floors-over`) instead of scrolling in a box of its own
 *                 inside it, with a second "More below". It adds up figures that do not depend on which
 *                 of the two layouts the part is in (the head, the two floors, the gaps), so the answer
 *                 cannot switch back and forth with its own effect. `--sk-reveal-floor` and
 *                 `--sk-places-floor` are lengths the stylesheet registers, so they read in px.
 * Used by:        ./useResultBox
 * Source:         new in the kit (Seasonal Cases, phone result, 2026-12-15); the height for Firefox
 *                 from the nightly browser run of 2026-12-16 (K186).
 */

const px = (value: string): number => Number.parseFloat(value) || 0;

// The least height of the part, or null where it has no head and reveal to add up.
export function floorsHeight(part: HTMLElement): number | null {
  const head = part.querySelector(':scope > .sk-result-head');
  if (head === null || part.querySelector(':scope > .sk-result-reveal') === null) return null;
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
  return head.getBoundingClientRect().height + floors + gaps + frame;
}

export function floorsOver(part: HTMLElement, room: number): boolean {
  const least = floorsHeight(part);
  return least !== null && least > room + 1;
}
