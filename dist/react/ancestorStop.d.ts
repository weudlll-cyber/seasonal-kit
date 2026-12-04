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
export declare function settleAncestors(box: HTMLElement): HTMLElement[];
export declare function releaseAncestors(box: HTMLElement): void;
