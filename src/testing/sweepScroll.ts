/**
 * @file   src/testing/sweepScroll.ts
 * @brief  The sweep's way to bring a list's first rows into the window, and to put the scroll back (K138, K371).
 *
 * Responsibility: two small functions that run in the page (each is sent as source by `page.evaluate`, so each carries what it uses):
 *                 - `scrollToRows` brings the last of a list's first rows into the window by scrolling what scrolls the list as a
 *                   whole (the page, or the docked screen's content), never the list's own box the rows are in: it scrolls that
 *                   box's place into view and leaves the box at its top, so a row hidden inside its own box is still found
 *                   missing. It remembers every scroll position it moved;
 *                 - `restoreScroll` puts them back, so the checks after it see the page as it opened.
 *                 (The result frame's own looks, `rowsMeasure`, `partFacts` and `resultLines`, went with the frame in step B, K371.)
 * Source:         new in the kit (owner decision 2026-12-03, amending K138); the result-frame part removed in step B.
 */
type Saved = [Element, number][];

export function scrollToRows(args: { readonly selector: string; readonly least: number }): void {
  const scrollersAbove = (el: Element): Element[] => {
    const out: Element[] = [];
    for (let up = el.parentElement; up !== null; up = up.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(up).overflowY)) out.push(up);
    }
    out.push(document.scrollingElement ?? document.documentElement);
    return out;
  };
  const rows = [...document.querySelectorAll(args.selector)];
  const last = rows[Math.min(args.least, rows.length) - 1];
  if (last === undefined) return;
  // The list's own box, where it scrolls and has more to show: it stays at its top; it is the box that is brought into the window.
  const own = last.closest('.sk-scroll-box');
  const box = own !== null && own.scrollHeight > own.clientHeight + 1 ? own : undefined;
  const target = box ?? last;
  const saved: Saved = scrollersAbove(target).map((s) => [s, s.scrollTop]);
  (window as unknown as Record<string, Saved>)['__skScrolled'] = saved;
  target.scrollIntoView({ block: 'nearest' });
}

export function restoreScroll(): void {
  const kept = window as unknown as Record<string, Saved | undefined>;
  for (const [el, top] of kept['__skScrolled'] ?? []) el.scrollTop = top;
  delete kept['__skScrolled'];
}
