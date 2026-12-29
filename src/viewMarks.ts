/**
 * @file   src/viewMarks.ts
 * @brief  The kit's one decision for every shared switch point: from the window's size and the
 *         root font size, marked on `<html>`, so script and CSS never disagree (K167).
 *
 * Responsibility: `readView(width, height, rootPx)` is the pure decision. Every switch point is a
 *                 size in root-font steps (rem): the px value at a 16 px root font divided by 16, so
 *                 900 px is 56.25 rem. The window's size is divided by the root font's, so a very
 *                 large browser font setting reflows the layout (WCAG 1.4.10), and so does a root
 *                 font set on the page, as the sweep and sk-compare set it (`sk-root-font`): a media
 *                 query in em would follow the first only.
 *
 *                 Why script marks and not CSS media queries (looked at again for K261):
 *                 a media query's rem is the browser's initial font size, never the root font a page
 *                 sets (`html { font-size }`), and a page can set it, so the queries would disagree
 *                 with the script that fits the screen by exactly that size. And
 *                 the script needs the same decision (`useDockView`, the fit's refit on a change, the
 *                 px-counting `viewHeightPx` and `viewWidthPx` below), so one function marks the page and CSS reads the marks:
 *                 two decisions, one in CSS and one in script, are what K167 ended. It is not only for
 *                 the tests: they set the page's root font because a page can.
 *
 *                 `watchView(listener)` marks `<html>` on
 *                 start, on `resize` and on `sk-root-font`, and tells its listener, while anyone
 *                 watches (a count, as the kit's components do through `useViewMarks`). The marks
 *                 (a mark with no value is on, absent is off):
 *                 - `data-sk-view="desktop|phone"`: phone under 56.25 rem wide or in portrait (since
 *                   v0.58.0, the phone layout of css/shell.css, css/bar.css, css/dock.css);
 *                 - `data-sk-under-640`, `-600`, `-400`, `-360`: the phone's width steps, at most
 *                   40, at most 37.5, at most 25, under 22.5 rem wide (css/shell.css, header.css,
 *                   ball.css, bar.css);
 *                 - `data-sk-two-columns`: from 56.25 rem wide, portrait or not (the result's two
 *                   columns, css/frames.css);
 *                 - `data-sk-signed-in-as`: from 100 rem wide ("Signed in as", css/header-account.css);
 *                 - `data-sk-low-strip`: under 47.5 rem high (the low strip and the call slot with it,
 *                   css/dock.css, css/call.css);
 *                 - `data-sk-low-sheet`: at most 40 rem high (the phone's open chat, css/dock.css);
 *                 - `data-sk-large-text`: the root font is over 16 px, the reader's setting or a root
 *                   font set on the page (the result's first part grows with its content in a place
 *                   narrower than 50 rem, css/frames.css; it stands for what were two px minimums, 340
 *                   and 801 px, that kept that rule from applying at 100 %).
 *                 Since v0.60.0 a change of the root font size by the browser's setting, which fires
 *                 neither, is heard too, through a 1 rem gauge box a ResizeObserver watches (K168), so
 *                 the fit (./fit `watchFit`) fits again without a resize.
 *                 `viewHeightPx()` and `viewWidthPx()` give the window's size in px at a 16 px root
 *                 font, for the code that still counts px: `useViewHeight` (./react/dockSight; its height is
 *                 what `callSlot` and `dockStripHeight` take) and the header's `foldBelow`
 *                 (./react/useHeaderFold).
 * Source:         new in the kit (owner decision of 2026-12-09, K167; Seasonal Bingo Royale's sweep
 *                 48378286077). The desktop/phone choice is `useDockView`'s of v0.58.0 (./react/dockSight).
 */
import { ROOT_FONT_EVENT } from './refit.js';

export type DockView = 'desktop' | 'phone';

// The switch points, in rem: the px value at a 16 px root font divided by 16 (K155's list).
export const SWITCH_REM = {
  phoneWidth: 56.25,
  step640: 40,
  step600: 37.5,
  step400: 25,
  step360: 22.5,
  signedInAs: 100,
  lowStrip: 47.5,
  lowSheet: 40,
} as const;

export interface ViewReading {
  readonly view: DockView;
  readonly marks: Readonly<Record<string, boolean>>;
}

// The browser's own root font size in px, what every rem step above is counted from.
const NORMAL_ROOT_PX = 16;

// The root font's size in px, 16 where it cannot be read (a test DOM, a font set to nothing).
export function rootFontPx(): number {
  const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return Number.isFinite(px) && px > 0 ? px : NORMAL_ROOT_PX;
}

// The decision, from a window size and the root font size, all in px.
export function readView(width: number, height: number, rootPx: number): ViewReading {
  const w = width / rootPx;
  const h = height / rootPx;
  // Portrait is a height at least the width, as the media query has it (a square is a phone).
  const view: DockView = w >= SWITCH_REM.phoneWidth && width > height ? 'desktop' : 'phone';
  return {
    view,
    marks: {
      'data-sk-under-640': w <= SWITCH_REM.step640,
      'data-sk-under-600': w <= SWITCH_REM.step600,
      'data-sk-under-400': w <= SWITCH_REM.step400,
      'data-sk-under-360': w < SWITCH_REM.step360,
      'data-sk-two-columns': w >= SWITCH_REM.phoneWidth,
      'data-sk-signed-in-as': w >= SWITCH_REM.signedInAs,
      'data-sk-low-strip': h < SWITCH_REM.lowStrip,
      'data-sk-low-sheet': h <= SWITCH_REM.lowSheet,
      'data-sk-large-text': rootPx > NORMAL_ROOT_PX,
    },
  };
}

const readNow = (): ViewReading => readView(window.innerWidth, window.innerHeight, rootFontPx());

// The window's size in px as a 16 px root font would show it (what the px-counting code compares).
export const viewWidthPx = (): number => (window.innerWidth * 16) / rootFontPx();
export const viewHeightPx = (): number => (window.innerHeight * 16) / rootFontPx();

function mark(reading: ViewReading): void {
  const root = document.documentElement;
  root.setAttribute('data-sk-view', reading.view);
  for (const [name, on] of Object.entries(reading.marks)) {
    if (on) root.setAttribute(name, '');
    else root.removeAttribute(name);
  }
}

function unmark(): void {
  const root = document.documentElement;
  root.removeAttribute('data-sk-view');
  for (const name of Object.keys(readNow().marks)) root.removeAttribute(name);
}

// A listener hears every resize with the view and whether the view or a mark changed by it. A resize that changes
// neither (a scroll bar that came or went) is no news to a fitted screen, which is not fitted again for it; the header
// and the chat sheet decide again at every new width (./react/useHeaderFold, ./sheetLeast).
type Listener = (view: DockView, changed: boolean) => void;
const listeners = new Set<Listener>();

// The reading the listeners last heard, as one string.
let heard = '';
const keyOf = (reading: ViewReading): string =>
  reading.view +
  Object.values(reading.marks)
    .map((on) => (on ? '1' : '0'))
    .join('');

function update(): void {
  const reading = readNow();
  mark(reading);
  const key = keyOf(reading);
  const changed = key !== heard;
  heard = key;
  for (const listener of listeners) listener(reading.view, changed);
}

// A box 1 rem wide that takes no room and shows nothing: a ResizeObserver on it hears the root
// font size change by a browser's font setting, which fires neither a resize nor `sk-root-font`
// (K168). Browsers only; a test's DOM may have no ResizeObserver.
function watchRootFont(): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  const gauge = document.createElement('span');
  gauge.setAttribute('aria-hidden', 'true');
  gauge.style.cssText =
    'position:fixed;top:0;left:0;width:1rem;height:0;visibility:hidden;pointer-events:none';
  document.body.append(gauge);
  let width = gauge.getBoundingClientRect().width;
  // The first delivery only reports the start; a later one with another width is a change.
  const watch = new ResizeObserver(() => {
    const now = gauge.getBoundingClientRect().width;
    if (now === width) return;
    width = now;
    update();
  });
  watch.observe(gauge);
  return () => {
    watch.disconnect();
    gauge.remove();
  };
}

let stopRootFont = (): void => undefined;

// Marks the page now and follows it until the returned function is called; the last one to go
// takes the marks off. The listener hears the view once at once (the window may have changed since
// the first render) and on every change: a resize, `sk-root-font` and, since v0.60.0, the root font
// size changed by the browser's setting.
export function watchView(listener: Listener = () => undefined): () => void {
  if (listeners.size === 0) {
    window.addEventListener('resize', update);
    document.addEventListener(ROOT_FONT_EVENT, update);
    stopRootFont = watchRootFont();
  }
  listeners.add(listener);
  update();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    window.removeEventListener('resize', update);
    document.removeEventListener(ROOT_FONT_EVENT, update);
    stopRootFont();
    heard = '';
    unmark();
  };
}

// The view now, with no marking (the first render of a component reads it).
export const viewNow = (): DockView => readNow().view;
