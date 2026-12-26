/**
 * @file   src/testing/sweepFloors.ts
 * @brief  The sweep's floors: at least so many items of a list wholly in sight, or its first so
 *         many.
 *
 * Responsibility: an owner's decision that a screen shows at least N rows is declared on the
 *                 sweep's screen (`floors`), with the decision's number. A floor holds at the
 *                 sizes it names (all of the sweep's without them) and at the root fonts it names
 *                 (16 px without them: such a decision speaks of normal text). With `first` (since
 *                 v0.41.0) the floor asks for the list's first items, not any: a top three, say,
 *                 that a list scrolled past its start does not show. `floorLines` is
 *                 one look's findings; `uncheckedFloors` names the floors no look of the sweep
 *                 would ever check, which would pass for ever; `leftOut` says that a floor's sizes
 *                 are all missing from the looks, which a narrowed walk may do (since v0.43.0).
 * Depends on:     ../placingRows (the placings' selector), ./sweepResult (the page's rows and their scroll),
 *                 ./screens (types); @playwright/test (types)
 * Source:         new in the kit (K116), from Mini Games' guess list of 26 rows, which a
 *                 large-text rule cut to 8 unseen by the sweep (its CI run 45913237237), and
 *                 Bingo Royale's 7 places in the docked result.
 */
import type { Page } from '@playwright/test';

import { PLACING_ROWS } from '../placingRows.js';
import { restoreScroll, resultLines, scrollToRows } from './sweepResult.js';
import type { Size } from './screens.js';

export interface VisibleFloor {
  // The list's items, one match each (a CSS selector).
  readonly selector: string;
  readonly least: number;
  // The first `least` items are whole, in the page's order, not any `least` of them.
  readonly first?: boolean;
  // The decision that asks for it, as the game numbers it: it stands in the finding.
  readonly decision: string;
  readonly sizes?: readonly Size[];
  readonly fonts?: readonly number[];
}

interface At {
  readonly size: Size;
  readonly font: number;
}

// How many of the items lie wholly inside the window and inside every box that scrolls them (the
// first `leading` run only, with `leading`). A plain measurement: no rule of the kit's own is in it.
function wholeIn(args: { selector: string; leading: boolean }): number {
  const fits = (el: Element): boolean => {
    const r = el.getBoundingClientRect();
    if (r.top < -0.5 || r.bottom > window.innerHeight + 0.5) return false;
    for (let up = el.parentElement; up !== null; up = up.parentElement) {
      if (!/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowY)) continue;
      const box = up.getBoundingClientRect();
      if (r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) return false;
    }
    return true;
  };
  const items = [...document.querySelectorAll(args.selector)];
  if (!args.leading) return items.filter(fits).length;
  const first = items.findIndex((el) => !fits(el));
  return first < 0 ? items.length : first;
}

const sameSize = (one: Size, other: Size): boolean =>
  one.width === other.width && one.height === other.height;

const holds = (floor: VisibleFloor, at: At): boolean =>
  (floor.fonts ?? [16]).includes(at.font) &&
  (floor.sizes ?? [at.size]).some((s) => sameSize(s, at.size));

// What this look shows too few of.
export async function floorLines(
  page: Page,
  floors: readonly VisibleFloor[],
  at: At,
): Promise<string[]> {
  // The kit's result frame must not scroll where its first part fits the screen (K138).
  const rows = floors.find((f) => f.first === true)?.selector ?? PLACING_ROWS;
  const lines: string[] = await resultLines(page, rows);
  for (const floor of floors.filter((f) => holds(f, at))) {
    // A top-n floor counts after the result's own scroller has brought the rows into the window
    // (since v0.50.1, K138); the scroll is put back for the checks that follow.
    if (floor.first === true) {
      await page.evaluate(scrollToRows, { selector: floor.selector, least: floor.least });
    }
    const seen = await page.evaluate(wholeIn, {
      selector: floor.selector,
      leading: floor.first === true,
    });
    if (floor.first === true) await page.evaluate(restoreScroll);
    if (seen < floor.least) {
      const what = floor.first === true ? 'of the first ' : 'of at least ';
      lines.push(
        `too few in sight: ${floor.selector}: ${String(seen)} ${what}${String(floor.least)} (${floor.decision})`,
      );
    }
  }
  return lines;
}

// The floors that none of these looks would check.
export function uncheckedFloors(
  floors: readonly VisibleFloor[],
  looks: readonly At[],
): VisibleFloor[] {
  return floors.filter((floor) => !looks.some((at) => holds(floor, at)));
}

// True where the floor names sizes and none of these looks has one of them.
export function leftOut(floor: VisibleFloor, looks: readonly At[]): boolean {
  const named = floor.sizes;
  if (named === undefined || named.length === 0) return false;
  return !looks.some((at) => named.some((size) => sameSize(size, at.size)));
}
