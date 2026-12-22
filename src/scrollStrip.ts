/**
 * @file   src/scrollStrip.ts
 * @brief  A wheel or a swipe on a scroll box's strip scrolls the box (v0.66.8, the swipe v0.66.9).
 *
 * Responsibility: `carryStrip(box)` does both below, in Chromium only (v0.66.9): Firefox and WebKit scroll the strip
 *                 themselves and report a wheel's pixels undivided (the nightly: 150 px for a step of 100 at 1.5 where
 *                 the carry was on). `carryStripTouch(box)` does the same for a vertical swipe that starts on the strip: the box follows
 *                 the finger exactly from the browser's touch slop on (as the rows do), stops where the finger
 *                 leaves it, and nothing is written after the touch ends (K204); a sideways swipe is the browser's. The touch's target may be a
 *                 descendant: the browser gives a touch near the strip to a control close by.
 *                 `carryStripWheel(box)` makes the wheel work over the strip, the bottom border the sign's words stand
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

// Whether a point (the wheel's or a finger's) is on the box's bottom border, the strip.
function onStrip(box: HTMLElement, clientY: number): boolean {
  return clientY > box.getBoundingClientRect().top + box.clientTop + box.clientHeight;
}

// The distance a finger goes before the browser takes a touch for a swipe and the rows begin to follow it (Chromium's
// touch slop; measured: a swipe of 150 px on the rows moves the box 135). The strip does the same, so a swipe
// on it and one on the rows end in the same place.
const SLOP = 15;

// A swipe that starts on the strip, from the first touch: where the box stood, where the finger was, and, once
// the swipe has gone more than the slop, the finger's place the box follows from (null: not yet a swipe).
interface Swipe {
  x: number;
  y: number;
  top: number;
  anchor: number | null;
}

// A swipe that starts on the strip scrolls the box exactly with the finger, from the slop on, and stops where the
// finger leaves it: nothing is written after the touch ends. Chromium at a display scale of 1.5 or 2 gives a touch on
// a scroll box's border to nobody, as it does the wheel. A swipe that goes sideways is left to the browser.
function carryStripTouch(box: HTMLElement): () => void {
  if (box === box.ownerDocument.documentElement) return () => undefined;
  let swipe: Swipe | null = null;
  const start = (event: TouchEvent): void => {
    const touch = event.touches[0];
    swipe = null;
    // A finger near the strip's top edge is given to a control close by (the browser's touch adjustment): a
    // descendant as target counts, the place is what says it is the strip's.
    if (touch === undefined || event.touches.length !== 1 || !box.contains(event.target as Node))
      return;
    if (box.scrollHeight <= box.clientHeight || !onStrip(box, touch.clientY)) return;
    swipe = { x: touch.clientX, y: touch.clientY, top: box.scrollTop, anchor: null };
  };
  const move = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (swipe === null || touch === undefined || event.touches.length !== 1) {
      swipe = null;
      return;
    }
    // The browser takes a touch on the border for the page's (nobody's box): it is held back from the first move on,
    // while the slop is still being counted, as only the first moves of a touch can be stopped.
    if (event.cancelable) event.preventDefault();
    if (swipe.anchor === null) {
      const up = swipe.y - touch.clientY;
      if (Math.hypot(touch.clientX - swipe.x, up) < SLOP) return;
      if (Math.abs(touch.clientX - swipe.x) > Math.abs(up)) {
        swipe = null;
        return;
      }
      swipe.anchor = swipe.y - Math.sign(up) * SLOP;
    }
    const to = swipe.top + swipe.anchor - touch.clientY;
    box.scrollTop = Math.min(Math.max(to, 0), box.scrollHeight - box.clientHeight);
  };
  const end = (): void => {
    swipe = null;
  };
  box.addEventListener('touchstart', start, { passive: true });
  box.addEventListener('touchmove', move, { passive: false });
  box.addEventListener('touchend', end);
  box.addEventListener('touchcancel', end);
  return () => {
    box.removeEventListener('touchstart', start);
    box.removeEventListener('touchmove', move);
    box.removeEventListener('touchend', end);
    box.removeEventListener('touchcancel', end);
  };
}

// The page itself (the document element) has no strip of its own to carry a wheel over.
function carryStripWheel(box: HTMLElement): () => void {
  if (box === box.ownerDocument.documentElement) return () => undefined;
  const carry = (event: WheelEvent): void => {
    if (event.ctrlKey || event.deltaY === 0 || event.target !== box || !onStrip(box, event.clientY))
      return;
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

// Only Chromium gives a wheel or a touch on a box's border to nobody, and only it reports a wheel's pixels divided by
// the display scale (Firefox and WebKit scroll the strip themselves, a step of 100 moves the box 100: measured by
// the nightly, where carrying it moved 150 at 1.5). `userAgentData` is theirs alone.
const chromium = (): boolean => 'userAgentData' in navigator;

// Both: the wheel and a swipe on the strip. The returned function stops them.
export function carryStrip(box: HTMLElement): () => void {
  if (!chromium()) return () => undefined;
  const stops = [carryStripWheel(box), carryStripTouch(box)];
  return () => {
    for (const stop of stops) stop();
  };
}
