/**
 * @file   src/wholeRows.ts
 * @brief  A scrolling list box that shows whole rows only, without React (v0.62.0, K173).
 *
 * Responsibility: `watchWholeRows(box)` keeps the part of a `sk-scroll-box` above its "More below" strip to whole
 *                 rows when a screen is shown and whenever its list is laid out anew (a fit, its size, the strip,
 *                 rows that come or go), and at no other time. A box whose rows are cut is that much lower (its
 *                 inline `max-height`, since v0.64.4; up to v0.64.3 it kept its size and the room stood blank
 *                 below the sign): what stands below moves up. `--sk-scroll-cut` on the box says by how much.
 *                 Before a cut the parts around give a row its room (a row is never stretched, v0.66.11)
 *                 (./wholeRowsRoom, since v0.65.0). Each pass gives the box its full height back, measures
 *                 and cuts again, once. Where a cut top row stands in a list that no user has scrolled,
 *                 the pass moves it out of view.
 *                 A user's scroll (a wheel, a touch that moves, a key, the scrollbar) is never answered
 *                 (owner decision of 2026-12-21, v0.66.8): no pass at its end or while it runs, no scroll
 *                 written, no height changed, no row hidden. A list stays where the user leaves it, a row
 *                 may stand half under "More below", and the wheel reaches the list's true end. Up to v0.66.7
 *                 a pass at the end of each scroll moved the list again (it swung, stopped short or hid rows
 *                 for a frame); the plan no longer depends on the way a scroll went. Once a user has scrolled the box
 *                 no script moves it, and until it is laid out anew (a fit, its own size, its strip)
 *                 what its rows do is no reason to cut it again (./wholeRowsWatch).
 *                 Rows are `li`, `tr`, `[role=row]`
 *                 and `[data-sk-row]`; any other block without blocks inside counts too (a title, a button),
 *                 cards in a grid included. A row that a transform is still moving
 *                 (a rank that rises into place) counts where it will rest. Headings (`h1` to `h6`, a table head's row,
 *                 `[data-sk-row="head"]`) are never the last thing shown; `position: sticky` rows are pins
 *                 and cover the view's top or foot; a box that has any is taken out of the browser's scroll
 *                 anchoring. The first pass, and
 *                 the pass for a strip that came or a fit (./refit), run at once, before the paint
 *                 (since v0.64.0); the others run in a frame. A size observer's delivery never
 *                 changes a size: it only hides the rows now cut, for the frame until the next pass.
 *                 The box needs ./scrollMore's marks (`ScrollBox` or `useScrollHint`): a box that
 *                 does not scroll is left alone. Without a ResizeObserver (a test's DOM) nothing is watched.
 *                 The returned function stops it and takes its property off.
 * Depends on:     ./refit, ./wholeRowsCut, ./wholeRowsPlan, ./wholeRowsRoom, ./wholeRowsWatch
 * Used by:        ./react/useWholeRows
 * Source:         seasonal-bingo-royale apps/web/src/components/useWholeRows.ts at b1e3c7e (branch
 *                 fix/kit-0.57.1): its measuring, its frame-deferred write and its `max-height`.
 */
import { afterFit } from './refit.js';
import { rejudge } from './scrollMore.js';
import { cutOf, holdBack, release, setCut, uncut, unhold } from './wholeRowsCut.js';
import { planRows, rowsPast, type Row } from './wholeRowsPlan.js';
import { giveRoom } from './wholeRowsRoom.js';
import { watchChanges, watchUser } from './wholeRowsWatch.js';

const ROW = 'li, tr, [role="row"], [data-sk-row]';
const BLOCK = `${ROW}, p, h1, h2, h3, h4, h5, h6, div, ul, ol, table, section, header, footer`;
const HEAD = 'h1, h2, h3, h4, h5, h6, thead tr, [data-sk-row="head"]';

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
    // No box of its own (a grid of cells): what it holds are the boxes.
    if (style.display === 'contents') {
      collect(child, rows, pins);
      continue;
    }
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
function frameOf(box: HTMLElement): {
  viewTop: number;
  scale: number;
  outer: number;
  height: number;
} {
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
    outer: outer.height / scale,
    height: outer.height / scale - borders - (bar > 2 ? bar : 0) + cutOf(box),
  };
}

interface View {
  // What of the box's full height shows rows.
  readonly height: number;
  readonly rows: ReadonlyArray<Row & { readonly element: Element }>;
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
      block: !element.matches(ROW),
      element,
    };
  });
  return { height, rows, pinTop, pinBottom, sticky: pins.length > 0 };
}

const skipped = (box: HTMLElement, listsOnly: boolean): boolean =>
  box.dataset['skScrolls'] !== 'true' || (listsOnly && box.querySelector(ROW) === null);

// Inside a size observer's delivery no size changes, an inner one included (another observer of the box
// would be left with a notification: the "loop" notice): the rows now cut are hidden where they are,
// and the pass of the next frame cuts the box anew.
function hold(box: HTMLElement, listsOnly: boolean): void {
  if (skipped(box, listsOnly)) return;
  unhold(box);
  const view = measure(box);
  const room = {
    ...view,
    height: view.height - cutOf(box),
    scrollTop: box.scrollTop,
    contentEnd: box.scrollHeight,
  };
  const past = rowsPast(view.rows, room, planRows(view.rows, room, false).cut);
  holdBack(
    box,
    past.map((row) => row.element),
  );
}

// One pass: gives a row its room (./wholeRowsRoom) and cuts the foot to
// the last whole row. `align`: where a cut top row stands, moves it away (a box no user has scrolled).
// The full height can pull a box scrolled to its end back up: the position from before is what counts.
function fit(box: HTMLElement, listsOnly: boolean, align: boolean): void {
  if (skipped(box, listsOnly)) {
    release(box);
    return;
  }
  const at = box.scrollTop;
  const cut = cutOf(box);
  release(box);
  // Cut and strip are one decision: a box whose rows fit whole without its strip is judged so here, in the
  // pass that would cut it, and no frame of it stands cut with the sign on (v0.66.11, K207).
  if (!rejudge(box)) return;
  giveRoom(box, () => measure(box));
  // The full height, the old cut put back: the rows (a sticky one included) are measured as they
  // show. All in one step, so no size observer hears of a height in between.
  const full = frameOf(box).outer;
  setCut(box, cut, full);
  if (box.scrollTop !== at) box.scrollTop = at;
  const view = measure(box);
  // A game's sticky head may grow with the scroll position (a pinned own row). The browser's scroll
  // anchoring would then move the box, this would move it back, and so on without end: here only one
  // of the two places the box.
  if (view.sticky) box.style.setProperty('overflow-anchor', 'none');
  const plan = planRows(
    view.rows,
    { ...view, scrollTop: box.scrollTop, contentEnd: box.scrollHeight },
    align,
  );
  if (Math.abs(cutOf(box) - plan.cut) >= 0.5) {
    uncut(box);
    setCut(box, plan.cut, full);
  }
  if (Math.abs(box.scrollTop - plan.scrollTop) >= 0.5) box.scrollTop = plan.scrollTop;
}

// `listsOnly` (since v0.64.0): cut only while the box holds list rows, for a box whose content is
// the game's and may as well be a picture (the result's reveal).
export function watchWholeRows(box: HTMLElement, listsOnly = false): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  let frame = 0;
  // A user has scrolled the box: no script moves it again, and until it is laid out anew its rows'
  // doings call for nothing.
  let moved = false;
  let frozen = false;
  // The height a pass left the box at: a size report of that alone is its own cut, no reason to
  // measure again (up to v0.64.3 a cut changed no size).
  let left = -1;
  const run = (): void => {
    frame = 0;
    fit(box, listsOnly, !moved);
    left = box.offsetHeight;
  };
  const now = (): void => {
    cancelAnimationFrame(frame);
    run();
  };
  // One pass per frame, whatever called for it, and never inside an observer's delivery.
  const soon = (): void => {
    if (frame === 0) frame = requestAnimationFrame(run);
  };
  const stopUser = watchUser(box, () => {
    moved = true;
    frozen = true;
  });
  const stopWatching = watchChanges(box, {
    left: () => left,
    frozen: () => frozen,
    thaw: () => {
      frozen = false;
    },
    soon,
    now,
    hold: () => {
      hold(box, listsOnly);
    },
  });
  // The first pass before the first paint, and one in the same step as each fit (./refit).
  run();
  const stopRefit = afterFit(box, () => {
    frozen = false;
    now();
  });
  return () => {
    stopRefit();
    cancelAnimationFrame(frame);
    stopUser();
    stopWatching();
    release(box);
    box.style.removeProperty('overflow-anchor');
  };
}
