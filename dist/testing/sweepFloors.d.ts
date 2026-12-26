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
import type { Size } from './screens.js';
export interface VisibleFloor {
    readonly selector: string;
    readonly least: number;
    readonly first?: boolean;
    readonly decision: string;
    readonly sizes?: readonly Size[];
    readonly fonts?: readonly number[];
}
interface At {
    readonly size: Size;
    readonly font: number;
}
export declare function floorLines(page: Page, floors: readonly VisibleFloor[], at: At): Promise<string[]>;
export declare function uncheckedFloors(floors: readonly VisibleFloor[], looks: readonly At[]): VisibleFloor[];
export declare function leftOut(floor: VisibleFloor, looks: readonly At[]): boolean;
export {};
