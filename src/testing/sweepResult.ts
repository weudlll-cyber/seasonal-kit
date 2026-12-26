/**
 * @file   src/testing/sweepResult.ts
 * @brief  The sweep's looks at a result's rows, measured in the page and never by size
 *         (v0.50.1, K138): the rows reached by scrolling the result's own scroller, and whether the
 *         result scrolls only where it must.
 *
 * Responsibility: small functions that run in the page (each is sent as source by `page.evaluate`,
 *                 so each carries what it uses) and the Node side that decides:
 *                 - `scrollToRows` brings the first rows into the window by scrolling what
 *                   scrolls the result as a whole (the page, or the docked screen's content),
 *                   never the result's own box the rows are in (the kit's placings box): it
 *                   scrolls that box's place into view and leaves the box at its top, so a row
 *                   hidden inside its own box is still found missing. It remembers every scroll
 *                   position it moved; `restoreScroll` puts them back, so the checks after it see
 *                   the page as it opened;
 *                 - `rowsMeasure` (its floor) and `partFacts` measure the kit's result frame (a
 *                   first part with `.sk-result-first`, not a panel): the first three real rows,
 *                   the part's head, padding and gaps, and the room its scroller gives it;
 *                 - `rowsMeasure` (its cut; since v0.52.1, K138 covers panel results too) counts the first
 *                   three real rows of a kit panel result (`data-sk-variant` panel) that its own
 *                   boxes cut off: a panel keeps its content's height, so it must show them
 *                   wholly before it scrolls, at every size and font; `resultLines` reports them;
 *                 - `resultLines(page, rows, measure)` decides: where head, the reveal's 4 rem
 *                   and the three real rows fit the screen (or the docked part above the chat)
 *                   the first part must end inside it; where they do not, the result scrolls and
 *                   that is accepted, there and nowhere else. It is the same everywhere, from
 *                   what the page measures: no size list, no game's exception. In the phone's page
 *                   (the docked main that scrolls, every row shown, K261) the part is as high as
 *                   its content and there is nothing to find. With `measure` it says only "fits"
 *                   or "scrolls", for a report.
 * Depends on:     @playwright/test (types)
 * Source:         new in the kit (owner decision 2026-12-03, amending K138).
 */
import type { Page } from '@playwright/test';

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
  // The box the rows are in: the nearest ancestor of the kit's part that scrolls and has more to
  // show. It stays at its top; it is the box that is brought into the window.
  const part = last.closest('.sk-result-first');
  const box = scrollersAbove(last).find(
    (s) => part?.contains(s) === true && s.scrollHeight > s.clientHeight + 1,
  );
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

// How many real rows the result's checks look at: the first three (K138).
const FIRST_ROWS = 3;

// Two measures of a kit result's first real rows, in one function, so the choice of the rows is
// written once and sent to the page once (audit 11-5; each function sent to the page carries what it
// uses). Not a panel (`panel` false): where the last of the first rows of the placings ends, from the
// box's top, or null without a kit result or without rows; measured here, not read from the frame's
// own property, so a frame that did not keep it is found out. A panel (`panel` true): how many of its
// first rows its own boxes cut off (a row ending below the panel's first part, or below a box inside
// it that clips), or null for no panel or no rows.
export function rowsMeasure(args: {
  readonly rows: string;
  readonly panel: boolean;
  readonly count: number;
}): number | null {
  // The first `count` rows of `root` with a box, none of them inside a row already kept.
  const firstRows = (root: Element): Element[] => {
    const kept: Element[] = [];
    for (const row of root.querySelectorAll(args.rows)) {
      if (row.getClientRects().length === 0 || kept.some((k) => k.contains(row))) continue;
      kept.push(row);
      if (kept.length === args.count) break;
    }
    return kept;
  };
  const floor = (): number | null => {
    const places = document.querySelector(
      '.sk-result:not([data-sk-variant="panel"]) .sk-result-places',
    );
    const last = places === null ? undefined : firstRows(places).at(-1);
    if (places === null || last === undefined) return null;
    const origin = places.getBoundingClientRect().top - places.scrollTop;
    return Math.ceil(last.getBoundingClientRect().bottom - origin);
  };
  const cut = (): number | null => {
    const first = document.querySelector('.sk-result[data-sk-variant="panel"] .sk-result-first');
    const kept = first === null ? [] : firstRows(first);
    if (first === null || kept.length === 0) return null;
    const cutOff = (row: Element): boolean => {
      const bottom = row.getBoundingClientRect().bottom;
      for (let up = row.parentElement; up !== null; up = up.parentElement) {
        const clips =
          up === first || /auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowY);
        if (clips && bottom > up.getBoundingClientRect().bottom + 1) return true;
        if (up === first) break;
      }
      return false;
    };
    return kept.filter(cutOff).length;
  };
  return args.panel ? cut() : floor();
}

export interface PartFacts {
  // Padding, the head and the gaps between the tracks, and the reveal's floor where there is one.
  readonly others: number;
  readonly stacked: boolean;
  readonly height: number;
  // The room the part's scroller gives it from the part's top, and the part's top in it.
  readonly room: number;
  readonly top: number;
  // The part stands in the phone's page, the docked main that scrolls with every row of its lists shown (K261): it is
  // as high as its content there, and no part of it is meant to end inside the screen.
  readonly page: boolean;
}

// What the first part is made of and where it lies; null for no kit result or a panel.
export function partFacts(): PartFacts | null {
  const first = document.querySelector<HTMLElement>(
    '.sk-result:not([data-sk-variant="panel"]) .sk-result-first',
  );
  const head = first?.querySelector('.sk-result-head');
  const places = first?.querySelector('.sk-result-places');
  if (first == null || head == null || places == null) return null;
  const reveal = first.querySelector('.sk-result-reveal');
  const px = (value: string): number => Number.parseFloat(value) || 0;
  // What the part's own sizes add up to besides the placings' rows.
  const others = (): number => {
    const style = getComputedStyle(first);
    const gaps = px(style.rowGap) * (reveal === null ? 1 : 2);
    // The reveal's floor as the page has it (a registered length, css/frames-base.css), not a copy of its 4 rem.
    const floor = reveal === null ? 0 : px(style.getPropertyValue('--sk-reveal-floor'));
    const pad = px(style.paddingTop) + px(style.paddingBottom);
    return pad + head.getBoundingClientRect().height + floor + gaps;
  };
  // The nearest box that scrolls the part, else the page: its room, and the part's top in it.
  const place = (): { room: number; top: number; page: boolean } => {
    let scroller: HTMLElement | null = first.parentElement;
    while (scroller !== null && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement;
    }
    const top = first.getBoundingClientRect().top;
    if (scroller === null)
      return { room: window.innerHeight, top: top + window.scrollY, page: false };
    const inside = top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const page =
      document.documentElement.getAttribute('data-sk-view') === 'phone' &&
      scroller.classList.contains('sk-docked-main');
    return { room: scroller.clientHeight, top: inside, page };
  };
  // Side by side (the wide layout) is not this check's.
  const below =
    reveal === null ||
    places.getBoundingClientRect().top >= reveal.getBoundingClientRect().bottom - 1;
  return {
    others: others(),
    stacked: below,
    height: first.getBoundingClientRect().height,
    ...place(),
  };
}

// The findings for a panel result, or null where the result is no panel (or is only measured).
async function panelLines(page: Page, rows: string): Promise<string[] | null> {
  const cut = await page.evaluate(rowsMeasure, { rows, panel: true, count: FIRST_ROWS });
  if (cut === null) return null;
  return cut === 0
    ? []
    : [`the panel cuts ${String(cut)} of its first three placings before it scrolls (K138)`];
}

// The findings for the kit's result frame (none where the part cannot fit the screen). With
// `measure`, "fits" or "scrolls" instead, or nothing where the check does not apply.
export async function resultLines(page: Page, rows: string, measure = false): Promise<string[]> {
  // A panel keeps its content's height: its first three rows must be whole before it scrolls.
  const panel = measure ? null : await panelLines(page, rows);
  if (panel !== null) return panel;
  const floor = await page.evaluate(rowsMeasure, { rows, panel: false, count: FIRST_ROWS });
  const facts = floor === null ? null : await page.evaluate(partFacts);
  if (floor === null || facts === null || !facts.stacked) return [];
  return judge(facts, floor, measure);
}

// What the part's facts say, given the height of its three rows.
function judge(facts: PartFacts, floor: number, measure: boolean): string[] {
  const needed = facts.others + floor;
  const available = facts.room - facts.top;
  // The result scrolls where its floors need more than the screen has, and always in the phone's page, which shows every
  // row: the part is as high as its content there (K261).
  const scrolls = facts.page || needed > available + 1;
  if (measure) return [scrolls ? 'scrolls' : 'fits'];
  const bottom = facts.top + facts.height;
  if (scrolls || bottom <= facts.room + 1) return [];
  return [
    `the result's first part runs ${String(Math.round(bottom - facts.room))} px past the screen, though head, the reveal's floor and three rows need ${String(Math.round(needed))} of ${String(Math.round(available))} px (K138)`,
  ];
}
