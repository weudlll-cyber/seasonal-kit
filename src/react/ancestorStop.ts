/**
 * @file   src/react/ancestorStop.ts
 * @brief  The scrolling ancestor a watched box leaves with nothing to focus (v0.52.1).
 *
 * Responsibility: a box that stops scrolling (./useScrollTabStop) stops being a Tab stop, and an
 *                 ancestor that still scrolls may then hold nothing focusable at all, which axe
 *                 flags (`scrollable-region-focusable`; Seasonal Bingo Royale's spectator card
 *                 column at 1920x950, 32 px). `settleAncestors(box)` looks at every ancestor of the
 *                 box up to the page: one that scrolls (content taller or wider, `overflow` auto or
 *                 scroll) with no focusable element in it is given `tabindex="0"` and the mark
 *                 `data-sk-ancestor-stop`; one the kit marked before that no longer needs it (it
 *                 stopped scrolling, or something focusable is in it again, the watched box among
 *                 them) is released. The kit sets no name: the box is the game's, and a name is the
 *                 game's too (`aria-label` on it, and a role if it wants one; ADOPTION says so).
 *                 `releaseAncestors(box)` takes back every stop it set when the box goes.
 * Depends on:     nothing
 * Source:         new in the kit; Seasonal Bingo Royale PR #90 (docs/MORNING.md), 2026-12-04.
 */

const MARK = 'data-sk-ancestor-stop';

// What a keyboard can reach (a stop this file made in an ancestor counts: it is one).
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const scrolls = (el: HTMLElement): boolean => {
  const style = getComputedStyle(el);
  return (
    (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(style.overflowY)) ||
    (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(style.overflowX))
  );
};

const hasFocusable = (el: HTMLElement): boolean =>
  [...el.querySelectorAll(FOCUSABLE)].some((inner) => inner.getClientRects().length > 0);

function ancestorsOf(box: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let up = box.parentElement; up !== null; up = up.parentElement) {
    if (up === document.body || up === document.documentElement) break;
    out.push(up);
  }
  return out;
}

// The ancestors that scroll, so the caller can watch their size too.
export function settleAncestors(box: HTMLElement): HTMLElement[] {
  const scrolling: HTMLElement[] = [];
  for (const up of ancestorsOf(box)) {
    const needs = scrolls(up) && !hasFocusable(up);
    if (scrolls(up)) scrolling.push(up);
    if (needs && !up.hasAttribute('tabindex')) {
      up.tabIndex = 0;
      up.setAttribute(MARK, '');
    } else if (!needs && up.hasAttribute(MARK)) {
      up.removeAttribute('tabindex');
      up.removeAttribute(MARK);
    }
  }
  return scrolling;
}

export function releaseAncestors(box: HTMLElement): void {
  for (const up of ancestorsOf(box)) {
    if (!up.hasAttribute(MARK)) continue;
    up.removeAttribute('tabindex');
    up.removeAttribute(MARK);
  }
}
