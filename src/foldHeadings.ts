/**
 * @file   src/foldHeadings.ts
 * @brief  The fold of a scrolling screen does not cut a part's heading in half (v0.65.0, v0.66.10), and never a
 *         game's drawing or board (v0.67.1, K219).
 *
 * A drawing (`data-sk-draw`, ./drawingBox) is shown whole or below the fold, whatever blank band that leaves,
 * unless it is as high as the view: the page scrolls rather than cut a board. Half rows are for lists only.
 *
 * Responsibility: `watchFold(box)`, on a box that scrolls as a whole (the docked screen's content): where the
 *                 box's foot would cut a part's heading, the strip of "More below" reaches up to where the part
 *                 starts, so the part waits below the fold (a band of no more than half the view and smaller than
 *                 the part's first row). A heading the foot shows whole stays where it stands and its
 *                 first row may stand partly under the strip: no blank band above "More below" (v0.66.10, owner
 *                 decision of 2026-12-22; v0.65.0 moved the part for a cut first row, v0.65.1 for a band of up to
 *                 half the view and a sixth where the heading was whole, and Cases' rows of 90 px left bands of 20
 *                 to 53 px blank). A part that draws a foot (border, background or shadow) and
 *                 holds nothing under the fold, only its own padding and border, gets that room from the top
 *                 paddings around it and its own (three quarters of each at most), so the fold stands below
 *                 its whole foot (v0.65.1; v0.66.4 counts the part's own padding and its background, and
 *                 no longer needs the foot to be within its border and padding). The box keeps its size. It looks again after a resize, new content and a fit, and not after a scroll
 *                 (v0.66.8, owner decision of 2026-12-21: a list the user scrolls stays where the user leaves it;
 *                 up to v0.66.7 the strip changed with the position at the end of each scroll, and the phone's page
 *                 stopped short of its end). Once a user has scrolled the box only its own size, its strip and a
 *                 fit look again (./foldWatch). A part more than half the view high is left to be
 *                 scrolled through. The returned function stops it and takes the strip back.
 * Depends on:     ./foldRoom, ./foldWatch, ./refit
 * Used by:        ./react/DockedScreen
 * Source:         new in the kit.
 */
import { afterFit } from './refit.js';
import { set, takeBack } from './foldRoom.js';
import { watchChanges, watchUser } from './foldWatch.js';
import { px } from './px.js';

const HEADING = 'h1, h2, h3, h4, h5, h6';
// A blank band above the strip is smaller than the row it hides and no more than half of the view; else it is
// blank room, and the box is left as it stands.
const BAND = 2;
const bandFits = (band: number, row: number, view: number): boolean =>
  band < row && band <= view / BAND;
const ROW = 'li, tbody tr, [role="row"], [data-sk-row]';

// What of a part has to show together: from where it starts to the end of its first row.
function spanOf(box: HTMLElement, heading: Element): { top: number; head: number; bottom: number } {
  // The part starts with the outermost element the heading opens.
  let start = heading;
  while (start.parentElement !== null && start.parentElement !== box) {
    if (start.parentElement.firstElementChild !== start) break;
    start = start.parentElement;
  }
  const first = heading.parentElement?.querySelector(ROW) ?? heading.nextElementSibling ?? heading;
  return {
    top: start.getBoundingClientRect().top,
    head: heading.getBoundingClientRect().bottom,
    bottom: first.getBoundingClientRect().bottom,
  };
}

// A game's drawing (./drawingBox) or board is no list: it is shown whole or not at all (K219). Its span is
// the whole element, so the sign never lies over a part of it.
const drawingSpan = (el: Element): { top: number; head: number; bottom: number; board: true } => {
  const rect = el.getBoundingClientRect();
  return { top: rect.top, head: rect.bottom, bottom: rect.bottom, board: true };
};

// What has to show whole or not at all, from the top down: each part's heading with its first row, and
// each drawing as a whole.
function spansOf(box: HTMLElement): Array<ReturnType<typeof spanOf> & { board?: true }> {
  return [
    ...[...box.querySelectorAll(HEADING)].map((heading) => spanOf(box, heading)),
    ...[...box.querySelectorAll('[data-sk-draw]')].map(drawingSpan),
  ].sort((a, b) => a.top - b.top);
}

// Whether a part the fold cuts waits below it: one that starts under the box's top, a drawing whatever band that
// leaves (K219), a heading under `bandFits`.
const movesBelow = (span: ReturnType<typeof spansOf>[number], sign: number, top: number): boolean =>
  span.top > top &&
  (span.board === true ||
    bandFits(Math.max(0, sign - span.top), span.bottom - span.top, sign - top));

// How far above its own foot the box has to end so that no part is cut there.
function foldCut(box: HTMLElement): number {
  const outer = box.getBoundingClientRect();
  const style = getComputedStyle(box);
  const top = outer.top + (Number.parseFloat(style.borderTopWidth) || 0);
  const foot = outer.bottom - (Number.parseFloat(style.borderBottomWidth) || 0);
  // What the sign covers is cut as well: the fold is judged at the sign's top, and a part it moves
  // waits below the box's own foot, so the sign stands in the empty room above it (v0.67.0).
  const sign = foot - (Number.parseFloat(style.getPropertyValue('--sk-scroll-fade-height')) || 0);
  let fold = sign;
  // From the last part up: a fold moved above one part may cut the one before.
  for (const span of spansOf(box).reverse()) {
    // A part that starts in the sign's own room is under it, and moves as well; one below the foot is not seen.
    if (span.top >= (fold === sign ? foot : fold) - 0.5 || span.bottom <= fold + 0.5) continue;
    // A heading that the foot shows whole stays where it stands, its first row partly under the strip: no
    // blank band (v0.66.10, owner decision of 2026-12-22; Cases' rows are 90 px high, so a band of 20 to 53 px
    // is always smaller than the row and stood blank). Only a heading the foot itself cuts moves below the
    // fold with its row, and under `bandFits`. A drawing the fold cuts moves whole, whatever band that
    // leaves (K219): the page scrolls rather than cut a board; one as high as the view cannot move.
    if (span.head <= fold + 0.5) continue;
    if (movesBelow(span, sign, top)) fold = span.top;
  }
  return fold === sign ? 0 : foot - fold;
}

// Whether a part draws a foot of its own: a border, a background or a shadow.
function drawsFoot(style: CSSStyleDeclaration): boolean {
  const filled = !/^(|transparent|rgba\(\s*0,\s*0,\s*0,\s*0\))$/.test(style.backgroundColor);
  return (
    px(style.borderBottomWidth) > 0 ||
    filled ||
    !['', 'none'].includes(style.backgroundImage) ||
    !['', 'none'].includes(style.boxShadow)
  );
}

// How much of a part's bottom holds no content, only foot: its padding and border and, going down to its
// last child, that child's own (a card in a panel in a page: the panel's foot and the card's).
function footBand(part: Element): number {
  let last: Element | undefined;
  let end = Number.NEGATIVE_INFINITY;
  for (const child of part.children) {
    const rect = child.getBoundingClientRect();
    if (rect.height > 0 && rect.bottom > end) {
      end = rect.bottom;
      last = child;
    }
  }
  if (last === undefined) {
    const style = getComputedStyle(part);
    return px(style.paddingBottom) + px(style.borderBottomWidth);
  }
  return part.getBoundingClientRect().bottom - end + footBand(last);
}

// The deepest foot the fold may be moved below: no padding could give more.
const MOST = 64;

// How far a part's foot (border and padding, with its background) is under the fold while all it holds is
// above it: 0 for none. A part cut in what it holds is the fold's other rule (`foldCut`).
function edgeOver(part: Element, foot: number): number {
  const over = part.getBoundingClientRect().bottom - foot;
  if (over <= 0.5 || over > MOST) return 0;
  return drawsFoot(getComputedStyle(part)) && over <= footBand(part) + 0.5 ? over : 0;
}

// How much of a top padding may go: three quarters, so the part keeps a margin above its content.
const giveOf = (pad: number): number => Math.floor((pad * 3) / 4);

// Moves a part whose foot the fold would cut up by taking from the top paddings around it and its own, the
// outermost first: the fold stands below a part's whole foot, border and padding (v0.65.1, Cases' winners at
// 1280 x 630; v0.66.4: a foot of 17 px was not covered by the half of two paddings, and a part whose foot is
// beyond all the paddings can give is left as it is).
function clearEdges(box: HTMLElement): void {
  const style = getComputedStyle(box);
  const foot = box.getBoundingClientRect().bottom - px(style.borderBottomWidth);
  let worst: { part: Element; over: number } | undefined;
  for (const part of box.querySelectorAll('*')) {
    const over = edgeOver(part, foot);
    if (over > (worst?.over ?? 0)) worst = { part, over };
  }
  if (worst === undefined) return;
  const chain: Element[] = [worst.part];
  for (let e = worst.part.parentElement; e !== null && e !== box; e = e.parentElement)
    chain.unshift(e);
  const pads = chain.map((element) => px(getComputedStyle(element).paddingTop));
  let need = Math.ceil(worst.over);
  if (pads.reduce((sum, pad) => sum + giveOf(pad), 0) < need) return;
  chain.forEach((element, i) => {
    const pad = pads[i] ?? 0;
    const take = Math.min(need, giveOf(pad));
    if (take > 0) set(box, element as HTMLElement, 'padding-top', `${String(pad - take)}px`);
    need -= Math.max(0, take);
  });
}

function fit(box: HTMLElement): void {
  const at = box.scrollTop;
  takeBack(box);
  if (box.dataset['skScrolls'] !== 'true') return;
  if (box.scrollTop !== at) box.scrollTop = at;
  clearEdges(box);
  const cut = foldCut(box);
  if (cut < 0.5) return;
  const strip = Number.parseFloat(getComputedStyle(box).borderBottomWidth) || 0;
  set(box, box, 'border-bottom-width', `${String(strip + cut)}px`);
  // The sign stands in that border, over nothing: only what of the strip is left over the content fades (K247).
  const sign = px(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'));
  set(box, box, '--sk-fade-zone', `${String(Math.max(0, sign - strip - cut))}px`);
}

export function watchFold(box: HTMLElement): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  let frame = 0;
  // The height the last pass saw: a box that changes its own size later gets a new pass.
  let seen = 0;
  const now = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
    fit(box);
    seen = box.offsetHeight;
  };
  const soon = (): void => {
    if (frame === 0) frame = requestAnimationFrame(now);
  };
  // A user has scrolled the box: until it is laid out anew its parts' doings call for nothing.
  let frozen = false;
  const stopUser = watchUser(box, () => {
    frozen = true;
  });
  const stopWatching = watchChanges(box, {
    left: () => seen,
    frozen: () => frozen,
    thaw: () => {
      frozen = false;
    },
    soon,
    now,
    hold: () => undefined,
  });
  now();
  const stopRefit = afterFit(box, () => {
    frozen = false;
    now();
  });
  return () => {
    stopRefit();
    cancelAnimationFrame(frame);
    stopUser();
    stopWatching();
    takeBack(box);
  };
}
