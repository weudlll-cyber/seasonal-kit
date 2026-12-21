/**
 * @file   src/scrollStrip.ts
 * @brief  A wheel over a scroll box's strip scrolls the box (v0.66.8).
 *
 * Responsibility: `carryStripWheel(box)` makes the wheel work over the strip, the bottom border the sign's words stand
 *                 on, and over what a whole-rows cut adds to it (./wholeRowsCut). Chromium at a display scale of
 *                 1.5 or 2 (the owner's windows: 1280 x 630 and 1279 x 663 at 1.5, the phone at 2) gives a
 *                 wheel over a scroll box's border to nobody: the event reaches the page, with the box as its
 *                 target, and the list does not move (measured in a page of nothing else: at 1 and 1.25 it
 *                 scrolls, at 1.5 and 2 it does not). A list with a cut band under its rows stood still
 *                 under a pointer over the band. The box carries that wheel itself: the one move the user's
 *                 wheel asked for, the distance the browser would have given it, at once and not a frame
 *                 later; nothing is written when the wheel ends. Only an event on the box itself, below its padding box,
 *                 is carried; one over the rows or the scrollbar is the browser's. The returned function stops it.
 * Used by:        ./scrollMore
 * Source:         new in the kit (BACKLOG 180).
 */

// What the browser gives a wheel step in each delta mode: lines of 40 px (Chromium's own), pages of the view.
const LINE_PX = 40;

// The wheel's distance in px.
function distance(event: WheelEvent, box: HTMLElement): number {
  if (event.deltaMode === 1) return event.deltaY * LINE_PX;
  if (event.deltaMode === 2) return event.deltaY * box.clientHeight;
  // Pixels: the event gives them in the page's px divided by the display scale, as a wheel over the rows is
  // scrolled by what the screen was given (measured: 100 asked, deltaY 67 at 1.5 and 50 at 2).
  return event.deltaY * (box.ownerDocument.defaultView?.devicePixelRatio ?? 1);
}

// Whether the event's place is on the box's bottom border.
function overStrip(event: WheelEvent, box: HTMLElement): boolean {
  if (event.target !== box) return false;
  const rect = box.getBoundingClientRect();
  return event.clientY > rect.top + box.clientTop + box.clientHeight;
}

// The page itself (the document element) has no strip of its own to carry a wheel over.
export function carryStripWheel(box: HTMLElement): () => void {
  if (box === box.ownerDocument.documentElement) return () => undefined;
  const carry = (event: WheelEvent): void => {
    if (event.ctrlKey || event.deltaY === 0 || !overStrip(event, box)) return;
    const to = box.scrollTop + distance(event, box);
    const top = Math.min(Math.max(to, 0), box.scrollHeight - box.clientHeight);
    if (top === box.scrollTop) return;
    event.preventDefault();
    box.scrollTop = top;
  };
  box.addEventListener('wheel', carry, { passive: false });
  return () => {
    box.removeEventListener('wheel', carry);
  };
}
