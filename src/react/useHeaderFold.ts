/**
 * @file   src/react/useHeaderFold.ts
 * @brief  React hook: whether the app header folds its items into the Menu button, whenever
 *         they do not fit on one row.
 *
 * Responsibility: the header takes one row at every width (Bingo R1; "the top bar never takes
 *                 two rows"). Unfolded, its items show in the bar; when they would take a second
 *                 row (an item starts below another's bottom) it folds before the browser paints.
 *                 The answer depends only on the width and the items, never on how the page got
 *                 there (since v0.27.0): every decision measures the unfolded layout, also of a
 *                 folded header, and nothing is remembered from an earlier one. An unfolded
 *                 header is measured on every render; a folded one again when its items or
 *                 `foldBelow` change, when the window's width or the header's own size changes
 *                 (not through the fold itself: the size is noted after each decision, so one
 *                 change is one retry and nothing loops), and when web fonts have loaded
 *                 (`document.fonts` `ready` and `loadingdone`), since text set in a late font
 *                 changes its width. The header carries the answer as `data-sk-folded`
 *                 (../../css/header.css). No fixed width: what fits is measured, so a short bar
 *                 stays unfolded on a tablet and a long one (an admin's, the back link in website
 *                 mode) folds at 1280 px. Before it folds, the account's step badges give way
 *                 (since v0.33.0, `data-sk-steps`): all of them, then only the first, then none
 *                 in the bar; the fold is the last resort, and the folded menu shows all. A
 *                 render never reads the window: the first one is
 *                 unfolded and the layout effect decides before the paint.
 *                 The fold is decided with the header at scale 1, so it never depends on the page's fit; an
 *                 unfolded header then grows with the fit (`--sk-bar-scale`, since v0.60.1, K168) as far as
 *                 it keeps one row: the header carries only that limit (`--sk-bar-cap`, since v0.64.4), so
 *                 it follows every scale the fit tries, and the fit measures the room it really leaves. It
 *                 measures again, whatever its size, every time the page's fit is settled
 *                 (`sk-fit-page`, ../fitPage; since v0.69.0, K297).
 *                 A game may also pass `foldBelow` (since v0.13.0, Bingo's wish, K40): under that
 *                 window width the header is always folded, on top of the measure; from it up
 *                 the measure decides. Without it nothing changes.
 * Source:         seasonal-bingo-royale apps/web/src/shell/useBarFold.ts at 5c613c0 (its
 *                 `wraps`, the fold before paint), without its fixed 960 px; the fonts as
 *                 ../fit.ts watches them.
 */
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

import { PAGE_FIT_EVENT } from '../refit.js';
import { rootFontPx, viewWidthPx, watchView } from '../viewMarks.js';

// A pixel of rounding between a row's bottom and the next item's top is no second row.
const ROW_SLACK_PX = 1;

// The step badges the unfolded bar shows, from the most to none (../../css/header.css).
const STEP_LEVELS = ['all', 'one', 'none'] as const;

// True when an item of the header starts below another item's bottom (a second row). The
// controls' group and the fold's panel show their items in the bar while unfolded
// (display: contents), so those count.
function wraps(header: Element): boolean {
  const items = [...header.querySelectorAll(':scope > *, .sk-header-controls > *, .sk-menu > *')]
    .filter((e) => getComputedStyle(e).display !== 'contents')
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.height > 0);
  if (items.length === 0) return false;
  const firstBottom = Math.min(...items.map((r) => r.bottom));
  return items.some((r) => r.top >= firstBottom - ROW_SLACK_PX);
}

const SCALE = '--sk-bar-scale';
// The most the header grows by and keeps one row; ../../css/fit.css takes the lower of it and the
// page's scale. Not there where one row stays up to the ceiling.
const CAP = '--sk-bar-cap';

// An unfolded header grows with the page's fit (since v0.60.1) only as far as it keeps one row. That
// limit is the width's and the items', never the fit's: the largest of a few halvings between 1 and
// the ceiling that keeps one row. It is set as a cap, so the header follows every scale the fit tries
// at once, and the fit measures the room the header will really leave (since v0.64.4).
function grow(bar: HTMLElement): void {
  // No stylesheet: no ceiling, and no growth.
  const root = getComputedStyle(document.documentElement);
  const ceiling = parseFloat(root.getPropertyValue('--sk-fit-ceiling')) || 1;
  bar.style.setProperty(SCALE, String(ceiling));
  if (ceiling === 1 || !wraps(bar)) return;
  let [low, high] = [1, ceiling];
  for (let i = 0; i < 5; i++) {
    const mid = (low + high) / 2;
    bar.style.setProperty(SCALE, String(mid));
    if (wraps(bar)) high = mid;
    else low = mid;
  }
  bar.style.setProperty(CAP, String(low));
}

// Lays out the unfolded bar, at scale 1, with fewer and fewer step badges; true if one of them fits
// one row, which then stays.
function fitsUnfolded(bar: HTMLElement): boolean {
  bar.style.setProperty(SCALE, '1');
  bar.dataset['skFolded'] = 'false';
  return STEP_LEVELS.some((level) => {
    bar.dataset['skSteps'] = level;
    return !wraps(bar);
  });
}

// Folded or not, from nothing but the window, `foldBelow` and the unfolded layout, which is
// laid out for the measure and replaced by the answer before anything is painted. The badges
// give way before the bar folds; folded, the menu shows them all.
function decide(bar: HTMLElement, foldBelow: number | undefined): boolean {
  // `foldBelow` is a width in px at a 16 px root font (../viewMarks).
  const forced = foldBelow !== undefined && viewWidthPx() < foldBelow;
  bar.style.removeProperty(CAP);
  const folds = forced || !fitsUnfolded(bar);
  if (folds) bar.dataset['skSteps'] = 'all';
  else grow(bar);
  // The scale set for the measure comes off: the stylesheet gives it again.
  bar.style.removeProperty(SCALE);
  bar.dataset['skFolded'] = String(folds);
  return folds;
}

// What a decision was made for: the window's width and the header's own box.
const sizeOf = (bar: HTMLElement): string =>
  [
    window.innerWidth,
    rootFontPx(),
    document.documentElement.dataset['skFitPage'],
    bar.offsetWidth,
    bar.offsetHeight,
  ].join(' ');

interface Seen {
  readonly header: HTMLElement | null;
  // The size the last decision left behind.
  readonly size: string;
  // A reason to measure a folded header again.
  readonly stale: boolean;
}

// New sizes and late fonts: mark the decision stale and render again.
function useRetry(seen: RefObject<Seen>): void {
  const [, render] = useState(0);
  useEffect(() => {
    let live = true;
    const retry = (): void => {
      seen.current = { ...seen.current, stale: true };
      render((n) => n + 1);
    };
    const resized = (): void => {
      const { header, size } = seen.current;
      if (header !== null && sizeOf(header) !== size) retry();
    };
    // A resize, `sk-root-font` and the root font set in the browser (../viewMarks).
    const unwatch = watchView(resized);
    // The page's fit grows the header's own items (since v0.60.1, ../fitPage). Its announcement is a
    // reason of its own and not a size to compare: a folded header's box is the same whatever the
    // unfolded one would have taken, so a fold made while the fit was still on its way (a slow
    // WebKit run on CI, KF-24) has no changed size to be found out by (K297).
    document.addEventListener(PAGE_FIT_EVENT, retry);
    const box = seen.current.header;
    // Browsers only; a test's DOM may have no ResizeObserver, and no font set.
    const observer =
      typeof ResizeObserver === 'undefined' || box === null ? null : new ResizeObserver(resized);
    if (box !== null) observer?.observe(box);
    const fonts = document.fonts as FontFaceSet | undefined;
    fonts?.addEventListener('loadingdone', retry);
    void fonts?.ready.then(() => {
      if (live) retry();
    });
    return () => {
      live = false;
      unwatch();
      document.removeEventListener(PAGE_FIT_EVENT, retry);
      observer?.disconnect();
      fonts?.removeEventListener('loadingdone', retry);
    };
  }, [seen]);
}

// `inside`: an element inside the header; `items`: changes when its items may;
// `foldBelow`: a window width in px under which the header always folds (since v0.13.0).
export function useHeaderFold(
  inside: RefObject<HTMLElement | null>,
  items: string,
  foldBelow?: number,
): boolean {
  const [folded, setFolded] = useState(false);
  const seen = useRef<Seen>({ header: null, size: '', stale: true });
  useLayoutEffect(() => {
    seen.current = { ...seen.current, stale: true };
  }, [items, foldBelow]);
  // Before the browser paints: one row, or fold.
  useLayoutEffect(() => {
    const bar = inside.current?.closest<HTMLElement>('.sk-header') ?? null;
    if (bar === null) return;
    // A folded header with no new reason stays as it is (its open menu keeps its place).
    if (folded && !seen.current.stale) {
      seen.current = { ...seen.current, header: bar };
      return;
    }
    const answer = decide(bar, foldBelow);
    seen.current = { header: bar, size: sizeOf(bar), stale: false };
    if (answer !== folded) setFolded(answer);
  });
  useRetry(seen);
  return folded;
}
