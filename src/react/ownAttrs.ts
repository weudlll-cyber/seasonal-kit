/**
 * @file   src/react/ownAttrs.ts
 * @brief  The attributes a game may put on one row, step or item of a block: its own test id, data marks, class and
 *         title (K364).
 *
 * Responsibility: `OwnAttrs` is the set a game passes per row (`Ranking`), per step, winner or prize (`Podium`):
 *                 `data-*` marks, `className`, `title` and `id`. `withOwn(kit, attrs)` gives the props of the element:
 *                 the game's attributes first, the kit's own marks after them (a game cannot take away a mark the kit's
 *                 CSS or scroll box reads), and the game's `className` after the kit's classes, never in place of them.
 *                 A mark the kit reads and the game sets itself (`data-sk-volatile`) passes through: the kit sets none
 *                 of that name. The block writes no word and no style here.
 * Depends on:     nothing
 * Used by:        ./Ranking, ./Podium
 * Source:         new in the kit (K364): Bingo's `data-testid="standing-<id>"` rows, Mini Games' `ranking-rows` list
 *                 and `data-sk-volatile` rows (step A inventories of 2027-01-01).
 *                 `MoreButton` and `moreProps` are the one "show the rest" button of `Ranking` and `Podium`: the
 *                 project's words and `onMore`, and the marks a button that shows or hides something needs
 *                 (`aria-expanded`, `aria-controls`, a class, a test id).
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

/** A game's own attributes for one element. */
export type OwnAttrs = {
  readonly className?: string;
  readonly title?: string;
  readonly id?: string;
} & { readonly [K in `data-${string}`]?: string | number | boolean | undefined };

/** The button a block puts after its last item ("show the rest"): the project's words, and the marks it needs. */
export interface MoreButton {
  readonly label: ReactNode;
  readonly onMore: () => void;
  /** `aria-expanded`: a button that shows or hides the rest says which. */
  readonly expanded?: boolean;
  /** `aria-controls`: the id of what it shows. */
  readonly controls?: string;
  readonly className?: string;
  readonly 'data-testid'?: string;
}

/** The button's props: the kit's `sk-btn` class, then the game's. */
export function moreProps(
  more: MoreButton,
): ButtonHTMLAttributes<HTMLButtonElement> & { 'data-testid'?: string | undefined } {
  return {
    type: 'button',
    className: ['sk-btn', more.className].filter(Boolean).join(' '),
    onClick: more.onMore,
    'aria-expanded': more.expanded,
    'aria-controls': more.controls,
    'data-testid': more['data-testid'],
  };
}

/** The element's props: the game's attributes, then the kit's marks; the class is the kit's, then the game's. */
export function withOwn(
  kit: Readonly<Record<string, string | number | boolean | undefined>>,
  attrs: OwnAttrs | undefined,
): Record<string, string | number | boolean | undefined> {
  const { className: own, ...rest } = attrs ?? {};
  const { className: base, ...marks } = kit;
  const className = [base, own].filter((c) => typeof c === 'string' && c !== '').join(' ');
  return { ...rest, ...marks, className: className === '' ? undefined : className };
}
