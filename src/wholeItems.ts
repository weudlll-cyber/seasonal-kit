/**
 * @file   src/wholeItems.ts
 * @brief  As many items as show whole, and the rest counted: "+N more" (v0.65.0).
 *
 * Responsibility: `watchWholeItems(box, options)` shows the children of `box` that fit it whole and hides the
 *                 others (inline `display: none`), never cutting one. The element marked `data-sk-more-line`,
 *                 a child of the box or directly inside one (a game's button in a list's `li`, v0.66.2),
 *                 says how many are hidden: the kit writes the attribute's value into it, `{n}` as the count
 *                 ("+{n} more", "and {n} more"), and hides it where nothing is. The limit is the box's own
 *                 height, or `lines` rows of items (items side by side are one row, the count line
 *                 included), or both. `fromEnd` keeps the last items and hides the first (a game puts
 *                 the count line first then). A child marked `data-sk-own` (the viewer's) stays in sight.
 *                 `data-sk-more-rest` on the box is how many more the game knows of and renders no item
 *                 for (a server that names only some): they count into `{n}`, and the line shows even
 *                 where every item fits (v0.65.2).
 *                 It counts again after a resize and new content; the returned function shows all again and
 *                 stops. A box with no height and no `lines` (a test's DOM) shows all.
 * Depends on:     nothing
 * Used by:        ./react/useWholeItems
 * Source:         the same job four times outside the kit (2026-12-17): Mini Games
 *                 packages/ui/src/useFit.ts, Bingo apps/web/src/game/FittedNames.tsx (lines, then "and N
 *                 more"), the website client/src/components/useWholeItems.js (from the end).
 */

export interface WholeItemsOptions {
  readonly lines?: number | undefined;
  readonly fromEnd?: boolean | undefined;
}

const LINE = 'data-sk-more-line';
const REST = 'data-sk-more-rest';

const show = (element: HTMLElement, on: boolean): void => {
  const value = on ? '' : 'none';
  if (element.style.display !== value) element.style.display = value;
};

// The count line's mark on a child of the box: the child itself, or an element directly inside it.
const markOf = (child: Element): Element | null =>
  child.hasAttribute(LINE) ? child : child.querySelector(`:scope > [${LINE}]`);

// The count line among the children: itself and the element the kit writes into.
function lineOf(all: readonly HTMLElement[]): readonly [HTMLElement, Element] | null {
  for (const element of all) {
    const mark = markOf(element);
    if (mark !== null) return [element, mark];
  }
  return null;
}

// How many more the game knows of than it renders.
const restOf = (box: HTMLElement): number =>
  Math.max(0, Math.trunc(Number(box.getAttribute(REST))) || 0);

// Writes the number hidden into the count line and shows it.
function say([line, mark]: readonly [HTMLElement, Element], hidden: number): void {
  const text = String(mark.getAttribute(LINE)).replace('{n}', String(hidden));
  if (mark.textContent !== text) mark.textContent = text;
  show(line, true);
}

// Whether what is shown ends inside the box's height and takes no more rows than allowed.
function fits(box: HTMLElement, shown: readonly HTMLElement[], lines: number): boolean {
  const rects = shown.map((element) => element.getBoundingClientRect());
  const height = box.clientHeight;
  const foot = box.getBoundingClientRect().top + box.clientTop + height;
  if (height > 0 && rects.some((rect) => rect.bottom > foot + 1)) return false;
  return new Set(rects.map((rect) => Math.round(rect.top))).size <= lines;
}

function count(box: HTMLElement, options: WholeItemsOptions): void {
  const all = [...box.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
  const found = lineOf(all);
  const line = found?.[0];
  const items = all.filter((element) => element !== line);
  const lines = options.lines ?? Number.POSITIVE_INFINITY;
  for (const item of items) show(item, true);
  if (line !== undefined) show(line, false);
  const rest = restOf(box);
  if (rest === 0 && fits(box, items, lines)) return;
  // The ones that may go, the first to go first.
  const free = items.filter((item) => !item.hasAttribute('data-sk-own'));
  if (options.fromEnd !== true) free.reverse();
  let hidden = 0;
  const write = (): void => {
    if (found !== null) say(found, hidden + rest);
  };
  const fitted = (): boolean =>
    fits(
      box,
      all.filter((element) => element.style.display !== 'none'),
      lines,
    );
  // The game's own rest stands in the line before anything is hidden.
  if (rest > 0) {
    write();
    if (fitted()) return;
  }
  for (const item of free) {
    show(item, false);
    hidden += 1;
    write();
    if (fitted()) return;
  }
}

export function watchWholeItems(box: HTMLElement, options: WholeItemsOptions = {}): () => void {
  let frame = 0;
  const content = new MutationObserver(() => {
    later();
  });
  const watch = (): void => {
    content.observe(box, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: [REST],
    });
  };
  const now = (): void => {
    frame = 0;
    // Its own writing into the count line is no new content.
    content.disconnect();
    count(box, options);
    watch();
  };
  const later = (): void => {
    if (frame === 0) frame = requestAnimationFrame(now);
  };
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
  size?.observe(box);
  now();
  return () => {
    cancelAnimationFrame(frame);
    size?.disconnect();
    content.disconnect();
    for (const child of box.children) show(child as HTMLElement, markOf(child) === null);
  };
}
