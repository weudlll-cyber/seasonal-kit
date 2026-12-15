/**
 * @file   src/wholeRows.ts
 * @brief  A scrolling list box that shows whole rows only, without React (v0.62.0, K173).
 *
 * Responsibility: `watchWholeRows(box)` keeps the part of a `sk-scroll-box` above its "More below" strip to whole
 *                 rows, at rest and after each scroll. It writes `--sk-scroll-cut` on the box, which
 *                 ../css/scroll-box.css adds to the strip's bottom border: the box keeps its outer size, so
 *                 nothing around it moves and the fit sees no change (BACKLOG 156). After a scroll it moves a
 *                 cut top row out of view, in the direction of the scroll. Rows are `li`, `tr`, `[role=row]`
 *                 and `[data-sk-row]`; any other block without blocks inside counts too (a title, a button),
 *                 cards in a grid included. A row that a transform is still moving
 *                 (a rank that rises into place) counts where it will rest. Headings (`h1` to `h6`, a table head's row,
 *                 `[data-sk-row="head"]`) are never the last thing shown; `position: sticky` rows are pins
 *                 and cover the view's top or foot; a box that has any is taken out of the browser's scroll
 *                 anchoring. The first pass, and
 *                 the pass for a strip that came or a fit (./refit), run at once, before the paint
 *                 (since v0.64.0); the others run in a frame. It writes inside a size observer's
 *                 delivery only while web fonts are still loading. The box needs ./scrollMore's marks (`ScrollBox` or `useScrollHint`): a box that
 *                 does not scroll is left alone. Without a ResizeObserver (a test's DOM) nothing is watched.
 *                 The returned function stops it and takes its property off.
 * Depends on:     ./refit, ./wholeRowsPlan
 * Used by:        ./react/useWholeRows
 * Source:         seasonal-bingo-royale apps/web/src/components/useWholeRows.ts at b1e3c7e (branch
 *                 fix/kit-0.57.1): its measuring and its frame-deferred write; the cut is now the strip's own
 *                 border instead of the box's `max-height`.
 */
import { afterFit } from './refit.js';
import { planRows, type Row } from './wholeRowsPlan.js';

const ROW = 'li, tr, [role="row"], [data-sk-row]';
const BLOCK = `${ROW}, p, h1, h2, h3, h4, h5, h6, div, ul, ol, table, section, header, footer`;
const HEAD = 'h1, h2, h3, h4, h5, h6, thead tr, [data-sk-row="head"]';
const CUT = '--sk-scroll-cut';
const SIGN_LIFT = '--sk-scroll-sign-lift';
// Where the browser has no `scrollend`, a scroll has ended when it is this long quiet.
const REST_MS = 150;

interface Pin {
  readonly element: Element;
  readonly edge: 'top' | 'bottom';
  readonly offset: number;
}

// The pin an element is, or, for a table row, its sticky head cells.
function pinOf(element: Element): Pin | null {
  const cell = element.matches('tr') ? element.firstElementChild : null;
  for (const part of [element, cell]) {
    if (part === null) continue;
    const style = getComputedStyle(part);
    if (style.position !== 'sticky') continue;
    const top = Number.parseFloat(style.top);
    if (!Number.isNaN(top)) return { element: part, edge: 'top', offset: top };
    return { element: part, edge: 'bottom', offset: Number.parseFloat(style.bottom) || 0 };
  }
  return null;
}

// The rows and the pins of the box, in the order of the document.
function collect(box: Element, rows: Element[], pins: Pin[]): void {
  for (const child of box.children) {
    const style = getComputedStyle(child);
    if (style.position === 'absolute' || style.position === 'fixed') continue;
    const pin = pinOf(child);
    if (pin !== null) {
      pins.push(pin);
      continue;
    }
    const inner = child.matches(ROW) ? ROW : BLOCK;
    if (child.querySelector(inner) === null) rows.push(child);
    else collect(child, rows, pins);
  }
}

// How far a transform (a moved row rising or gliding into place) holds the element below where it lies:
// its own and its wrappers' up to the box. The rows are planned where they will rest, since nothing calls
// again when the movement ends.
function shiftY(element: Element, box: Element): number {
  let shift = 0;
  for (let at: Element | null = element; at !== null && at !== box; at = at.parentElement) {
    const { transform, translate } = getComputedStyle(at);
    // `matrix(a, b, c, d, x, y)` or `matrix3d(…)` with y 14th; `translate` is "x y".
    const parts = /^matrix(3d)?\((.+)\)$/.exec(transform);
    shift += Number(parts?.[2]?.split(',')[parts[1] === undefined ? 5 : 13] ?? 0);
    shift += Number.parseFloat((translate || '').split(' ')[1] ?? '') || 0;
  }
  return shift;
}

// The box's own frame in exact px. `offsetHeight` and `clientHeight` are whole numbers, and a fitted
// screen's boxes have fractions: only a difference beyond that rounding is a scale or a sideways scrollbar.
function frameOf(box: HTMLElement): { viewTop: number; scale: number; height: number } {
  const outer = box.getBoundingClientRect();
  const whole = box.offsetHeight;
  const scale =
    whole > 0 && outer.height > 0 && Math.abs(outer.height - whole) > 1 ? outer.height / whole : 1;
  const style = getComputedStyle(box);
  const top = Number.parseFloat(style.borderTopWidth) || 0;
  const borders = top + (Number.parseFloat(style.borderBottomWidth) || 0);
  const bar = whole - box.clientHeight - borders;
  return {
    viewTop: outer.top + top * scale,
    scale,
    height: outer.height / scale - borders - (bar > 2 ? bar : 0) + cutOf(box),
  };
}

const cutOf = (box: HTMLElement): number => Number.parseFloat(box.style.getPropertyValue(CUT)) || 0;

interface View {
  readonly height: number;
  readonly rows: readonly Row[];
  readonly pinTop: number;
  readonly pinBottom: number;
  // The box has sticky rows, stuck or not.
  readonly sticky: boolean;
}

// Where the rows lie in the content, and what the pins cover, in the box's own px (a scaled box included).
function measure(box: HTMLElement): View {
  const found: Element[] = [];
  const pins: Pin[] = [];
  collect(box, found, pins);
  const { viewTop, scale, height } = frameOf(box);
  const at = (y: number): number => (y - viewTop) / scale;
  let pinTop = 0;
  let pinBottom = 0;
  for (const pin of pins) {
    const r = pin.element.getBoundingClientRect();
    if (pin.edge === 'top' && at(r.top) <= pin.offset + 0.5) {
      pinTop = Math.max(pinTop, at(r.bottom));
    } else if (pin.edge === 'bottom' && at(r.bottom) >= height - cutOf(box) - pin.offset - 0.5) {
      pinBottom = Math.max(pinBottom, r.height / scale + pin.offset);
    } else {
      // A sticky row that is not stuck lies in the list as any other (an own row on its way up).
      found.push(pin.element);
    }
  }
  const rows = found.flatMap((element) => {
    const r = element.getBoundingClientRect();
    if (r.height <= 0) return [];
    const rest = box.scrollTop - shiftY(element, box);
    return {
      top: at(r.top) + rest,
      bottom: at(r.bottom) + rest,
      head: element.matches(HEAD) || element.closest('thead') !== null,
    };
  });
  return { height, rows, pinTop, pinBottom, sticky: pins.length > 0 };
}

// The cut is also given to the box's own sign (inherited by its `::after`, which a non-inherited custom
// property does not reach): the sign stands right under the last whole row, the leftover room below it
// (v0.64.2).
function setCut(box: HTMLElement, cut: number): void {
  if (Math.abs(cutOf(box) - cut) < 0.5) return;
  if (cut === 0) {
    box.style.removeProperty(CUT);
    box.style.removeProperty(SIGN_LIFT);
  } else {
    box.style.setProperty(CUT, `${String(cut)}px`);
    box.style.setProperty(SIGN_LIFT, `${String(cut)}px`);
  }
}

// One pass: cuts the foot to the last whole row and, after a scroll, moves a cut top row away.
function fit(box: HTMLElement, downward: boolean, listsOnly: boolean): void {
  if (box.dataset['skScrolls'] !== 'true' || (listsOnly && box.querySelector(ROW) === null)) {
    setCut(box, 0);
    return;
  }
  const view = measure(box);
  // A game's sticky head may grow with the scroll position (a pinned own row). The browser's scroll
  // anchoring would then move the box, this would move it back, and so on without end: here only one
  // of the two places the box.
  if (view.sticky) box.style.setProperty('overflow-anchor', 'none');
  const plan = planRows(view.rows, {
    ...view,
    scrollTop: box.scrollTop,
    contentEnd: box.scrollHeight,
    downward,
  });
  setCut(box, plan.cut);
  if (Math.abs(box.scrollTop - plan.scrollTop) >= 0.5) box.scrollTop = plan.scrollTop;
}

// Whether web fonts are still on their way (a test's DOM has no font set).
const fontsLoading = (): boolean =>
  (document as { fonts?: FontFaceSet }).fonts?.status === 'loading';

// Calls `rest` when a scroll has come to rest; the returned function stops listening.
function watchRest(box: HTMLElement, rest: () => void): () => void {
  if ('onscrollend' in box) {
    box.addEventListener('scrollend', rest, { passive: true });
    return () => {
      box.removeEventListener('scrollend', rest);
    };
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  const moved = (): void => {
    clearTimeout(timer);
    timer = setTimeout(rest, REST_MS);
  };
  (box as HTMLElement).addEventListener('scroll', moved, { passive: true });
  return () => {
    clearTimeout(timer);
    (box as HTMLElement).removeEventListener('scroll', moved);
  };
}

// `listsOnly` (since v0.64.0): cut only while the box holds list rows, for a box whose content is
// the game's and may as well be a picture (the result's reveal).
export function watchWholeRows(box: HTMLElement, listsOnly = false): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  let frame = 0;
  let last = box.scrollTop;
  let downward = true;
  const run = (): void => {
    frame = 0;
    fit(box, downward, listsOnly);
    last = box.scrollTop;
  };
  // One pass per frame, whatever called for it, and never inside an observer's delivery.
  const soon = (): void => {
    if (frame === 0) frame = requestAnimationFrame(run);
  };
  const stopRest = watchRest(box, () => {
    if (box.scrollTop !== last) downward = box.scrollTop > last;
    soon();
  });
  // While web fonts load, a face that swaps in re-sets the rows, and only this observer hears it
  // before the paint: cut inside its delivery then. The strip and the cut change the box's inside,
  // never its outer size, which is what the kit's observers of such a box watch.
  const size = new ResizeObserver(() => {
    (fontsLoading() ? now : soon)();
  });
  const now = (): void => {
    cancelAnimationFrame(frame);
    run();
  };
  const observe = (): void => {
    // The box's outer size: the cut itself does not change it.
    size.observe(box, { box: 'border-box' });
    for (const child of box.children) size.observe(child);
  };
  observe();
  const content = new MutationObserver(() => {
    observe();
    soon();
  });
  content.observe(box, { childList: true, subtree: true, characterData: true });
  // The strip comes or goes: cut in the same step, not a frame later with half a line in between
  // (since v0.64.0). The mark is never written inside a size observer's delivery (./scrollMore).
  const marks = new MutationObserver((records) => {
    if (records.some((r) => r.oldValue !== box.getAttribute('data-sk-scrolls'))) now();
  });
  marks.observe(box, { attributeFilter: ['data-sk-scrolls'], attributeOldValue: true });
  // The first pass before the first paint, and one in the same step as each fit (./refit).
  run();
  const stopRefit = afterFit(box, now);
  return () => {
    stopRefit();
    cancelAnimationFrame(frame);
    stopRest();
    size.disconnect();
    content.disconnect();
    marks.disconnect();
    box.style.removeProperty(CUT);
    box.style.removeProperty(SIGN_LIFT);
    box.style.removeProperty('overflow-anchor');
  };
}
