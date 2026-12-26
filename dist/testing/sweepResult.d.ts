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
 *                 - `rowsFloor` and `partFacts` measure the kit's result frame (a
 *                   first part with `.sk-result-first`, not a panel): the first three real rows,
 *                   the part's head, padding and gaps, and the room its scroller gives it;
 *                 - `panelCut` (since v0.52.1, K138 covers panel results too) counts the first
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
export declare function scrollToRows(args: {
    readonly selector: string;
    readonly least: number;
}): void;
export declare function restoreScroll(): void;
export declare function rowsFloor(args: {
    readonly rows: string;
}): number | null;
export declare function panelCut(args: {
    readonly rows: string;
}): number | null;
export interface PartFacts {
    readonly others: number;
    readonly stacked: boolean;
    readonly height: number;
    readonly room: number;
    readonly top: number;
    readonly page: boolean;
}
export declare function partFacts(): PartFacts | null;
export declare function resultLines(page: Page, rows: string, measure?: boolean): Promise<string[]>;
