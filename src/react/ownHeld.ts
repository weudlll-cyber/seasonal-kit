/**
 * @file   src/react/ownHeld.ts
 * @brief  "Held": the mark the kit sets on the viewer's own row while it is held at the head or the foot of whatever
 *         scrolls it (v0.68.0, K292, KF-18; the scroller read for the row since K302, KF-26).
 *
 * Responsibility: `watchOwnHeld(box)` sets `data-sk-own-held` (`top` or `foot`, the edge) on every own row
 *                 (`[data-sk-own]`) of the scroll box while that row is stuck at an edge of its scroller (the row's
 *                 `position: sticky` holds it there because its own place lies past the edge), and takes it off when the
 *                 row is at its own place. The scroller is the one the row's sticky position is held against: the
 *                 nearest ancestor from the box up that is not `overflow: visible` (the box itself, the docked main, a
 *                 game's own scrolling container), else the page. A box the phone's every-row rule opens
 *                 (`overflow: visible`) never scrolls, so what it holds is read from the scroller around it (KF-26).
 *                 ../../css/scroll-box.css draws the row's plate, the ground around it, as the row's own `box-shadow`
 *                 under that mark and only then: a row at its own place in the middle of a scrolling list covers
 *                 nothing. CSS cannot tell "stuck" for the row itself (a container query styles descendants only, and
 *                 a view timeline of a sticky element spans its containing block), so the kit reads it: the row's
 *                 rectangle against the scroller's inner edge plus the gap (`--sk-own-gap`), at every scroll (of any
 *                 scroller that holds the box), resize and change of the box's rows. The gap itself is the full one, not
 *                 the one the held number has reached, so the mark does not lag a frame behind the box's scroll-driven
 *                 animation. Where the scroller is not the box, the box's scroll-driven numbers (`--sk-own-held-top`
 *                 and `--sk-own-held-foot`) are 0 for ever, so the kit sets them on the row itself, 1 at the edge it is
 *                 held at, and the row's gap and plate follow the mark. A table row has its plate as any row.
 *                 It also gives a held row its corner (`--sk-own-corner`, the largest of its four computed roundings in
 *                 px, never more than half its shorter side): the plate's four corner shadows are the row's shape
 *                 shrunk by it, which has no rounding left, and cover the square corners of the row plus its gap that
 *                 the ring of a rounded row leaves bare (K303, KF-27). CSS cannot read a radius.
 *                 Since K365 it also marks the rows that a row held at the foot leaves cut (`data-sk-own-cut`: the previous
 *                 siblings that cross the line of its top less the band, or lie under it, down to the first that is whole;
 *                 the stylesheet draws them out, so only whole rows stand above the row and the band covers no text) and
 *                 gives the box the width of its scrollbar (`--sk-scrollbar`, which the foot shadow's right edge leaves
 *                 free: the rows stop at the client edge, and the shadow stood as a grey block in the strip beside the row).
 *                 One watcher per box, whoever asks (./ScrollBox, ./useScrollTabStop): it is counted and goes with the
 *                 last of them.
 * Used by:       ./ScrollBox, ./useScrollTabStop
 * Source:        new in the kit (K292).
 */

const MARK = 'data-sk-own-held';
const CUT = 'data-sk-own-cut';
const SCROLLBAR = '--sk-scrollbar';

// What a rectangle's rounding may differ by (css px) between "at the edge" and "held there".
const SLACK = 0.5;

// A css length in px, from a custom property's computed text ("3px"), else 0.
const px = (text: string): number => {
  const value = Number.parseFloat(text);
  return Number.isFinite(value) ? value : 0;
};

interface Place {
  top: number;
  bottom: number;
  below: boolean;
  above: boolean;
}

// The edge a row is held at, 'top' or 'foot', or null: its rectangle against the scroller's inner edge plus the reach.
function edgeOf(rect: DOMRect, at: Place & { reach: number }): 'top' | 'foot' | null {
  if (rect.height <= 0) return null;
  if (at.below && rect.top <= at.top + at.reach) return 'top';
  return at.above && rect.bottom >= at.bottom - at.reach ? 'foot' : null;
}

// The element a row's sticky position is held against: from the box up, the first that is not `overflow: visible`
// (`clip` does not scroll either); null where none is, the page (the body's overflow is the page's: it reaches the
// viewport, so the body and the root are the page, not scrollers of their own).
function scrollerOf(box: HTMLElement): HTMLElement | null {
  for (let el: HTMLElement | null = box; el; el = el.parentElement) {
    if (el === document.body || el === document.documentElement) return null;
    const overflow = getComputedStyle(el).overflowY;
    if (overflow !== 'visible' && overflow !== 'clip') return el;
  }
  return null;
}

// Where the scroller's inner edges lie in viewport px, and whether content lies past each: the page when `el` is null.
// `scale` is the viewport px of a css px of the box (a scaled screen), so a gap in css px reads against a rectangle.
function placeOf(el: HTMLElement | null, box: HTMLElement): Place & { scale: number } {
  const frame = box.getBoundingClientRect();
  const scale = box.offsetHeight === 0 ? 1 : frame.height / box.offsetHeight;
  if (el === null) {
    const page = document.documentElement;
    return {
      top: 0,
      bottom: page.clientHeight,
      below: window.scrollY > SLACK,
      above: window.scrollY + page.clientHeight < page.scrollHeight - SLACK,
      scale,
    };
  }
  const at = el === box ? frame : el.getBoundingClientRect();
  const top = at.top + el.clientTop * scale;
  return {
    top,
    bottom: top + el.clientHeight * scale,
    below: el.scrollTop > SLACK,
    above: el.scrollTop + el.clientHeight < el.scrollHeight - SLACK,
    scale,
  };
}

// The held numbers of a row whose scroller is not its box: the box's own scroll-driven ones read 0 there.
function forceNumbers(row: HTMLElement, edge: 'top' | 'foot' | null): void {
  if (edge === null) {
    row.style.removeProperty('--sk-own-held-top');
    row.style.removeProperty('--sk-own-held-foot');
    return;
  }
  row.style.setProperty('--sk-own-held-top', edge === 'top' ? '1' : '0');
  row.style.setProperty('--sk-own-held-foot', edge === 'foot' ? '1' : '0');
}

// The row's corner rounding in css px, the largest of its four corners, as the plate's corner shadows read it
// (`--sk-own-corner`, K303, KF-27): a corner's computed value is a length or a percentage of the row's own size, in one
// or two (an ellipse) parts; it never exceeds half the row's shorter side, which the browser's own clamp makes of it.
function cornerOf(row: HTMLElement): number {
  const style = getComputedStyle(row);
  const [width, height] = [row.offsetWidth, row.offsetHeight];
  let largest = 0;
  for (const corner of [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomLeftRadius,
    style.borderBottomRightRadius,
  ])
    corner.split(' ').forEach((part, i) => {
      const of = i === 0 ? width : height;
      const value = part.endsWith('%') ? (px(part) / 100) * of : px(part);
      largest = Math.max(largest, value);
    });
  return Math.min(largest, Math.min(width, height) / 2);
}

// Gives the held row its corner, the number the plate's corner shadows read, or takes it off a row that is not held.
function setCorner(row: HTMLElement, held: boolean): void {
  if (!held) {
    row.style.removeProperty('--sk-own-corner');
    return;
  }
  const corner = `${String(cornerOf(row))}px`;
  if (row.style.getPropertyValue('--sk-own-corner') !== corner)
    row.style.setProperty('--sk-own-corner', corner);
}

// The rows above a row held at the foot that a row is not shown whole for (K365): its previous siblings, nearest first,
// down to the first that lies wholly above `line` (the held row's top less the band's height). A row that crosses the
// line, lies in the band or lies under the held row is one of them; those above the first whole one are shown whole.
function rowsAbove(row: HTMLElement, line: number): HTMLElement[] {
  const cut: HTMLElement[] = [];
  for (
    let el = row.previousElementSibling;
    el instanceof HTMLElement;
    el = el.previousElementSibling
  ) {
    const rect = el.getBoundingClientRect();
    if (rect.height === 0) continue;
    if (rect.bottom <= line) break;
    cut.push(el);
  }
  return cut;
}

// Marks the rows above a held row as cut (`data-sk-own-cut`, css/scroll-box.css draws them out) and takes the mark off
// every row of `box` that is not one of them any more: above a row held at the foot only whole rows are seen, where
// the list's rows scroll under it, and no text lies under the band or cut by the row's top edge (K365).
function markCut(box: HTMLElement, cut: ReadonlySet<HTMLElement>): void {
  for (const el of cut) if (!el.hasAttribute(CUT)) el.setAttribute(CUT, '');
  for (const el of box.querySelectorAll<HTMLElement>(`[${CUT}]`))
    if (!cut.has(el) && el.closest('.sk-scroll-box') === box) el.removeAttribute(CUT);
}

// The scrollbar's width in css px, as `--sk-scrollbar` on the box: the rows stop at the box's client edge, and the foot
// shadow (css/scroll-box.css) stops there with them, not under the scrollbar where, beside a held row, it stood as a
// grey block of its own (K365). CSS cannot read it, and a box without the scrollbar sets 0.
function setScrollbar(box: HTMLElement): void {
  const width = `${String(Math.max(0, box.offsetWidth - box.clientWidth - 2 * box.clientLeft))}px`;
  if (box.style.getPropertyValue(SCROLLBAR) !== width) box.style.setProperty(SCROLLBAR, width);
}

// Marks or releases every own row of `box` (the rows of a box nested in it belong to that box). The mark's value says
// which edge the row is held at, so the band over the rows above (held at the foot only) needs no scroll-state query
// (Firefox has none).
export function markOwnHeld(box: HTMLElement): void {
  const scroller = scrollerOf(box);
  const place = placeOf(scroller, box);
  const cut = new Set<HTMLElement>();
  for (const row of box.querySelectorAll<HTMLElement>('[data-sk-own]')) {
    if (row.closest('.sk-scroll-box') !== box) continue;
    const style = getComputedStyle(row);
    const reach = (px(style.getPropertyValue('--sk-own-gap')) + SLACK) * place.scale;
    const rect = row.getBoundingClientRect();
    const edge = edgeOf(rect, { ...place, reach });
    if (scroller !== box) forceNumbers(row, edge);
    setCorner(row, edge !== null);
    if (edge === null) row.removeAttribute(MARK);
    else if (row.getAttribute(MARK) !== edge) row.setAttribute(MARK, edge);
    if (edge === 'foot') {
      const band = px(style.getPropertyValue('--sk-own-band')) * place.scale;
      for (const above of rowsAbove(row, rect.top - band)) cut.add(above);
    }
  }
  markCut(box, cut);
  setScrollbar(box);
}

const watchers = new WeakMap<HTMLElement, { count: number; stop: () => void }>();

function start(box: HTMLElement): () => void {
  const look = (): void => {
    markOwnHeld(box);
  };
  // A scroll event does not bubble, but every scroller that holds the box (or the page) is heard in the capture phase.
  const scrolled = (event: Event): void => {
    const target = event.target;
    if (target === document || (target instanceof Node && target.contains(box))) look();
  };
  document.addEventListener('scroll', scrolled, { capture: true, passive: true });
  window.addEventListener('resize', look, { passive: true });
  const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(look);
  sizes?.observe(box, { box: 'border-box' });
  const rows = new MutationObserver(look);
  rows.observe(box, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['data-sk-own'],
  });
  look();
  return () => {
    document.removeEventListener('scroll', scrolled, { capture: true });
    window.removeEventListener('resize', look);
    sizes?.disconnect();
    rows.disconnect();
    for (const row of box.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
      row.removeAttribute(MARK);
      forceNumbers(row, null);
      setCorner(row, false);
    }
    markCut(box, new Set());
    box.style.removeProperty(SCROLLBAR);
  };
}

// Watches one box until the returned function is called; a box watched twice is watched once.
export function watchOwnHeld(box: HTMLElement): () => void {
  const known = watchers.get(box);
  const watcher = known ?? { count: 0, stop: start(box) };
  watcher.count += 1;
  watchers.set(box, watcher);
  return () => {
    watcher.count -= 1;
    if (watcher.count > 0) return;
    watcher.stop();
    watchers.delete(box);
  };
}
