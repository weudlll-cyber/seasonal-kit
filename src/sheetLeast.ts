/**
 * @file   src/sheetLeast.ts
 * @brief  The least height of the phone's open chat sheet, from what the game puts in it (v0.64.4,
 *         K188).
 *
 * Responsibility: the open sheet always keeps its heading, what stands in its body (a hint, a field)
 *                 and one line of a message (owner decision of 2026-12-16). Only the game knows its
 *                 body, so it is measured: every box in it that scrolls by itself, and a frame, is
 *                 taken at one line (a frame at a line and a field) and the rest as it stands. `watchSheetLeast(sheet)` sets
 *                 `--sk-sheet-need` on the sheet (../css/dock.css takes it into the sheet's least
 *                 height, never past the screen). Where a short phone's sheet, which takes its room in
 *                 the flow, would then push the bar off the screen, the dock is marked
 *                 `data-sk-sheet-over` and the sheet lies over the screen as on a taller phone, so the
 *                 bar and its field stay whole. It measures again when the body's content, its width
 *                 or the view changes, and returns the stop, which takes the property off. A
 *                 measure turns styles for its own length only and runs in a frame of its own, never
 *                 inside a size observer's delivery.
 *                 The edges, box model and height seen it reckons with are ./dockRoom's, as the docked
 *                 screen's own need (./react/DockedScreen) has them.
 * Depends on:     ./dockRoom, ./fit (`FLOORS.row`), ./px, ./styleOver, ./viewMarks
 * Source:         new in the kit (a game's measure of 2026-12-16).
 */
import { DOCK_NEED, DOCKED_MAIN, edges, outside, seenHeight } from './dockRoom.js';
import { FLOORS } from './fit.js';
import { watchView } from './viewMarks.js';
import { px } from './px.js';
import { styleOver, type Decls } from './styleOver.js';

const NEED = '--sk-sheet-need';
const OVER = 'data-sk-sheet-over';
// One line of a message.
const LINE = '1.5rem';
// What a frame keeps: one line of a message (1.5rem) and the field under it (2.75rem, 44 px at a 16 px root), which the
// kit cannot see into (since v0.65.1: with one line the embedded chat's frame was 63 px high).
const LINE_AND_FIELD = '4.25rem';
// What a box that gives way is while it is measured: its least, and nothing stretches it.
const atHeight = (height: string): Decls => [
  ['flex', 'none'],
  ['height', height],
  ['min-height', height],
  ['max-height', height],
];
// What the boxes around it are: as high as their content.
const AS_HIGH_AS_CONTENT: Decls = [
  ['flex', 'none'],
  ['height', 'auto'],
  ['min-height', '0'],
  ['max-height', 'none'],
];

// A box that scrolls by itself, or a frame (an embedded chat): it can give way to one line.
function givesWay(el: HTMLElement): boolean {
  return el.tagName === 'IFRAME' || /auto|scroll/.test(getComputedStyle(el).overflowY);
}

// The height, as `min-height` takes it, with everything that gives way at one line.
export function sheetNeed(sheet: HTMLElement): number {
  const all = [...sheet.querySelectorAll<HTMLElement>('*')];
  const small = all.filter(givesWay);
  const around = all.filter((el) => !small.includes(el) && small.some((s) => el.contains(s)));
  const restore = [
    styleOver(sheet, AS_HIGH_AS_CONTENT),
    ...[...sheet.children].map((el) => styleOver(el as HTMLElement, [['flex', 'none']])),
    ...around.map((el) => styleOver(el, AS_HIGH_AS_CONTENT)),
    ...small.map((el) => styleOver(el, atHeight(el.tagName === 'IFRAME' ? LINE_AND_FIELD : LINE))),
  ];
  const need = sheet.offsetHeight - outside(getComputedStyle(sheet));
  for (const back of restore.reverse()) back();
  return Math.max(0, Math.ceil(need));
}

// What is seen without scrolling: the window, or less where a box around the docked screen cuts off
// or scrolls (a game's page box). `top` is that box's alone.
function seen(screen: Element | null): { top: number; end: number } {
  let top = -Infinity;
  let end = seenHeight();
  let el = screen?.parentElement ?? null;
  while (el !== null && el !== document.body && el !== document.documentElement) {
    if (/auto|scroll|hidden|clip/.test(getComputedStyle(el).overflowY)) {
      const box = el.getBoundingClientRect();
      top = Math.max(top, box.top);
      end = Math.min(end, box.bottom);
    }
    el = el.parentElement;
  }
  // A screen whose least height a page's own rule took away (a `min-height` of zero against the need
  // published for it) does not grow to hold the dock: its own end is then the room.
  if (screen instanceof HTMLElement && px(screen.style.getPropertyValue(DOCK_NEED)) > 0) {
    if (px(getComputedStyle(screen).minHeight) === 0)
      end = Math.min(end, screen.getBoundingClientRect().bottom);
  }
  return { top, end };
}

// The floor a squeezed scrolling box takes (../css/scroll-box.css). The content has it only once it
// scrolls, which the sheet's own room brings about, so the reckoning asks for it beforehand.
// The row floor is `FLOORS.row` (./fit), the one source: the fallback, for a game that does not load the kit's
// `fit.css`, is the same `max(px, rem)` that file declares (tests/fit-floors.test.ts keeps the two equal).
const FLOOR = `var(--sk-floor-row, max(${String(FLOORS.row)}px, ${String(FLOORS.row / 16)}rem))`;

// The height the content above the dock never gives up: its least height or, squeezed, the scroll
// floor as far as it has content, and its padding.
function keptAbove(screen: Element | null): number {
  const content = screen?.querySelector<HTMLElement>(DOCKED_MAIN) ?? null;
  if (content === null) return 0;
  const style = getComputedStyle(content);
  const own = px(style.minHeight) + outside(style);
  const back = styleOver(content, [['min-height', FLOOR]]);
  const floor = px(getComputedStyle(content).minHeight);
  back();
  return Math.max(own, Math.min(floor, content.scrollHeight), edges(style));
}

// Half a pixel: what a sum of several heights (each of them a rounded or fractional layout value) may differ from a
// place on the screen by, and still be the same place. Not the fit's tolerance (./fitMeasure, 0.05: one measurement of
// a box against the room layout gives it): this one covers a reckoning of many parts.
const HALF_PX = 0.5;

// Whether a sheet that takes its room in the flow leaves too little for the dock at its least: the
// docked screen's top, the height its content keeps, what stands above the sheet in the dock (the call
// strip), the sheet's least height and what stands below the sheet. Reckoned, not looked at: the screen makes that room for itself only a frame later.
function noRoom(dock: HTMLElement, sheet: HTMLElement): boolean {
  const style = getComputedStyle(sheet);
  if (style.position !== 'static') return false;
  const least = px(style.minHeight) + outside(style);
  // What stands below the sheet in the dock (the bar, its field); the dock may still be squeezed.
  const others = [...(sheet.parentElement?.children ?? [])].filter((el) => el !== sheet);
  const end = Math.max(0, ...others.map((el) => el.getBoundingClientRect().bottom));
  const below = Math.max(0, end - sheet.getBoundingClientRect().bottom);
  const screen = dock.parentElement;
  const above = (screen?.getBoundingClientRect().top ?? 0) + keptAbove(screen);
  const head = Math.max(0, sheet.getBoundingClientRect().top - dock.getBoundingClientRect().top);
  const need = above + head + least + below + px(getComputedStyle(dock).marginBottom);
  return need > seen(screen).end + HALF_PX;
}

// Sets what the sheet needs and, where the flow has no room for that, lays the sheet over the screen.
function give(sheet: HTMLElement): void {
  const dock = sheet.closest<HTMLElement>('.sk-chat-dock');
  // The old values are off while measuring: they are a floor and a place of the sheet itself.
  dock?.removeAttribute(OVER);
  sheet.style.removeProperty(NEED);
  sheet.style.setProperty(NEED, `${String(sheetNeed(sheet))}px`);
  if (dock === null || !noRoom(dock, sheet)) return;
  dock.setAttribute(OVER, '');
  // Above the bar as a rule; fixed to the window where a box around the screen would cut its head off.
  if (sheet.getBoundingClientRect().top < seen(dock.parentElement).top - HALF_PX)
    dock.setAttribute(OVER, 'fixed');
}

export function watchSheetLeast(sheet: HTMLElement): () => void {
  let frame = 0;
  const measure = (): void => {
    give(sheet);
  };
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  };
  measure();
  const content = new MutationObserver(later);
  content.observe(sheet, { childList: true, subtree: true, characterData: true });
  // A new width wraps the body anew; a test's DOM may have no ResizeObserver.
  let width = sheet.offsetWidth;
  const sized =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(() => {
          if (sheet.offsetWidth === width) return;
          width = sheet.offsetWidth;
          later();
        });
  sized?.observe(sheet);
  const unview = watchView(later);
  return () => {
    cancelAnimationFrame(frame);
    content.disconnect();
    sized?.disconnect();
    unview();
    sheet.style.removeProperty(NEED);
    sheet.closest('.sk-chat-dock')?.removeAttribute(OVER);
  };
}
