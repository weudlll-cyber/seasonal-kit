/**
 * @file   src/scrollMore.ts
 * @brief  Marks a scrolling box whose content continues below its bottom edge, without React
 *         (the one watcher behind the kit's "More below" sign, v0.60.0).
 *
 * Responsibility: `watchMore(box, onChange)` keeps `data-sk-more` ("true" or "false") on the box: true while
 *                 some of its content lies below the visible part, so ../css/scroll-box.css can draw
 *                 "More below" on it. It keeps `data-sk-scrolls` too (since v0.60.3; since v0.60.4, K170):
 *                 whether the content is taller than the box's inner height. The sign is drawn over the
 *                 box's bottom edge and takes no room (v0.67.0; up to v0.66.11 it was the box's bottom border, and a
 *                 wheel or a swipe over it had to be carried to the box, and a box as high as its content had to be probed
 *                 for a limit). Only the heading fold lowers the box's inside, with a
 *                 border of its own (./foldHeadings), and that border is read here. A change the size observer sees is written a frame later,
 *                 outside its delivery: a size changed inside it is the browser's "ResizeObserver loop"
 *                 notice. Follows scrolling, the box's own size, the size of its direct children (rows
 *                 arriving, a panel growing; with `deep`, theirs too) and content put into the box or
 *                 replaced deeper inside it. It
 *                 also marks the box `data-sk-scrolling` for a moment after each scroll
 *                 (./react/scrollingMark), so the thin scrollbar shows while it moves (K141). `onChange`
 *                 hears each answer (the hook's state). Without a ResizeObserver (a test's DOM) nothing is
 *                 watched. The returned function stops it and takes the marks off. Used by
 *                 ./react/useScrollHint (a `ScrollBox`) and ./fitScroll (a fitted screen that scrolls as a
 *                 whole, K168).
 *                 It marks `data-sk-edge` too (since v0.60.4, K170): `cut` while the box's bottom edge is clipped (by a
 *                 container, a scrolling ancestor or the window), `seen` while it shows, so ../css/scroll-box.css draws
 *                 the words (out of flow, on that edge) only where the edge is: one IntersectionObserver.
 *                 Which box takes the kit's least height (`data-sk-floor`, since v0.63.0) is `keepFloor` below.
 *                 Since v0.64.0 it looks again in the same step as a fit (./refit).
 *                 Since v0.67.2 (K227) "more" is real content below the edge (./contentBelow), not scroll height alone.
 * Depends on:     ./react/scrollingMark, ./refit, ./px, ./contentBelow
 * Source:         seasonal-bingo-royale apps/web/src/useScrollHint.ts at 829864a, moved out of
 *                 ./react/useScrollHint.
 */
import { clearScrolling, markScrolling } from './react/scrollingMark.js';
import { contentBelow } from './contentBelow.js';
import { afterFit } from './refit.js';
import { px } from './px.js';

// Which scrolling box takes the kit's least height (v0.63.0, BACKLOG 165; it was ./scrollFloor until v0.67.1):
// `keepFloor(box, overflows)` sets `data-sk-floor` where ../css/scroll-box.css is to keep a box at one row above
// its strip: only a box with no least height of its own (none, or 0, as a flex layout often writes it), so a
// game's larger floor is never replaced, and only where the box still scrolls at that height, so content shorter
// than a row cannot switch it on and off. `floorIsOff(box)` says, inside a size observer's delivery, whether the
// mark no longer fits the box.

// The box's own least height, read without the kit's rule. Style only: nothing is laid out while the mark is
// off, so no scroll position around the box can move.
function hasNoFloor(box: HTMLElement): boolean {
  const kept = box.dataset['skFloor'];
  delete box.dataset['skFloor'];
  const own = getComputedStyle(box).minHeight;
  if (kept !== undefined) box.dataset['skFloor'] = kept;
  return own === '' || own === 'auto' || Number.parseFloat(own) === 0;
}

// The box could take the floor and has not, or has it though it now has one of its own (a rule that applies
// since a resize): looked at again outside the delivery.
export const floorIsOff = (box: HTMLElement): boolean =>
  hasNoFloor(box) === (box.dataset['skFloor'] === undefined);

export function keepFloor(box: HTMLElement, overflows: () => boolean): void {
  if (!hasNoFloor(box)) {
    delete box.dataset['skFloor'];
    return;
  }
  box.dataset['skFloor'] = 'true';
  if (!overflows()) delete box.dataset['skFloor'];
}

// Less than a pixel of rounding is not "more", and neither is what is no content: bottom padding, a margin, an
// empty band (v0.67.2, K227; ./contentBelow). The size test comes first: it is cheap, and it answers "no" for
// every box that does not scroll.
const hasMore = (box: HTMLElement): boolean =>
  box.scrollHeight - box.scrollTop - box.clientHeight > 1 && contentBelow(box);

// The strip a scrolling box has: its bottom border, `--sk-scroll-fade-height` (a length ../css/scroll-box.css
// registers, so it is read in px) and what the heading fold added to it (./foldHeadings).
const borderOf = (box: HTMLElement): number => px(getComputedStyle(box).borderBottomWidth);

const KEEP = '--sk-scroll-keep';

// What the box, or a box in it, keeps in sight at once, in px (the placings' first three rows,
// ./react/useLeastRows).
const keptIn = (box: HTMLElement): number =>
  Number.parseFloat(
    (box.style.getPropertyValue(KEEP) === ''
      ? box.querySelector<HTMLElement>(`[style*="${KEEP}"]`)
      : box
    )?.style.getPropertyValue(KEEP) ?? '',
  ) || 0;

// Whether the box has room for its strip above what it keeps in sight. Its outer height does not
// change with the strip, so the answer does not either.
function hasRoom(box: HTMLElement): boolean {
  const keep = keptIn(box);
  if (keep === 0) return true;
  const strip = Number.parseFloat(
    getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'),
  );
  return box.offsetHeight - (strip || 0) >= keep;
}

// The strip the box shows now, in px: room its content gets back once it no longer scrolls
// (./fitMeasure).
export const stripShown = (box: HTMLElement): number =>
  box.dataset['skScrolls'] === 'true' ? borderOf(box) : 0;

// The strip the box shows while it scrolls, in px: 0 for a box that is not a kit scroll box
// (./react/useResultBox).
export const stripWhenScrolling = (box: HTMLElement): number =>
  box.classList.contains('sk-scroll-box')
    ? px(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'))
    : 0;

// Whether the box's bottom edge shows, as `data-sk-edge` ("seen" or "cut"). The words are fixed to that edge, so no
// container's clip reaches them: they are drawn only while the edge is in view. Fine steps, so a clip that moves a
// few pixels is heard (1 px of rounding is not a cut).
function watchEdge(box: HTMLElement): () => void {
  // The page itself (a screen fitted on it): its edge is the window's, which is always in view (since
  // v0.65.0, BACKLOG 150; up to v0.64.6 the page counted as cut and drew no words).
  if (box === box.ownerDocument.documentElement) {
    box.dataset['skEdge'] = 'seen';
    return () => {
      delete box.dataset['skEdge'];
    };
  }
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  const threshold = Array.from({ length: 201 }, (_, i) => i / 200);
  const edge = new IntersectionObserver(
    (entries) => {
      const last = entries.at(-1);
      if (last === undefined) return;
      const cut = last.intersectionRect.bottom < last.boundingClientRect.bottom - 1;
      box.dataset['skEdge'] = cut ? 'cut' : 'seen';
    },
    { threshold },
  );
  edge.observe(box);
  return () => {
    edge.disconnect();
    delete box.dataset['skEdge'];
  };
}

// Whether the content is taller than the box's inner height with the strip released.
function taller(box: HTMLElement): boolean {
  return box.scrollHeight - (box.clientHeight + stripShown(box)) > 1;
}

// Writes whether the box scrolls, and whether it takes the kit's least height (`keepFloor`).
function writeScrolls(box: HTMLElement): void {
  const scrolls = (): boolean => taller(box) && hasRoom(box);
  box.dataset['skScrolls'] = String(scrolls());
  // A floored box that still scrolls keeps it: taking it off to look would move the page.
  const floor = box.dataset['skFloor'];
  keepFloor(box, scrolls);
  // Where the floor came or went, the box has another height: the answer is read again.
  if (box.dataset['skFloor'] !== floor) box.dataset['skScrolls'] = String(scrolls());
}

// The box's content changes size inside a box that keeps its own. By their outer size, which is
// what the box's scroll height follows.
function observeContent(watch: ResizeObserver, box: HTMLElement, deep: boolean): void {
  const outer: ResizeObserverOptions = { box: 'border-box' };
  for (const child of box.children) {
    watch.observe(child, outer);
    if (deep) for (const inner of child.children) watch.observe(inner, outer);
  }
}

// Where a box's own scroll is heard: the page's on the document.
const scrollOf = (box: HTMLElement): HTMLElement | Document =>
  box === box.ownerDocument.documentElement ? box.ownerDocument : box;

// `deep`: the children's children are followed too (since v0.64.0), for a box whose child keeps
// its size while the content in it grows (the docked screen's content box).
export function watchMore(
  box: HTMLElement,
  onChange?: (more: boolean) => void,
  deep = false,
): () => void {
  if (typeof ResizeObserver === 'undefined') return () => undefined;
  let later = false;
  let stopped = false;
  // `seen`: called by the size observer, whose delivery must not change the box's size.
  const mark = (seen: boolean): void => {
    const was = box.dataset['skScrolls'] === 'true';
    const scrolls = taller(box) && hasRoom(box);
    if (!seen) {
      writeScrolls(box);
    } else if ((scrolls !== was || (scrolls && floorIsOff(box))) && !later) {
      later = true;
      requestAnimationFrame(() => {
        later = false;
        if (!stopped) mark(false);
      });
    }
    // No strip for want of room, no words either: they would lie over a row.
    const now = hasMore(box) && hasRoom(box);
    box.dataset['skMore'] = String(now);
    onChange?.(now);
  };
  const watch = new ResizeObserver(() => {
    mark(true);
  });
  // The outer size: the strip changes only the inside.
  watch.observe(box, { box: 'border-box' });
  observeContent(watch, box, deep);
  // Content that arrives without the box or a watched child changing its size.
  const arrivals = new MutationObserver(() => {
    observeContent(watch, box, deep);
    mark(false);
  });
  arrivals.observe(box, { childList: true, subtree: true });
  // While the box is being scrolled its scrollbar shows, for a moment (since v0.53.0, K141).
  const onScroll = (): void => {
    mark(false);
    markScrolling(box);
  };
  scrollOf(box).addEventListener('scroll', onScroll, { passive: true });
  mark(false);
  const stops = [watchEdge(box), afterFit(box, mark.bind(null, false))];
  return () => {
    stopped = true;
    for (const stop of stops) stop();
    arrivals.disconnect();
    watch.disconnect();
    scrollOf(box).removeEventListener('scroll', onScroll);
    clearScrolling(box);
    delete box.dataset['skMore'];
    delete box.dataset['skScrolls'];
    delete box.dataset['skFloor'];
  };
}
