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
export declare function watchWholeItems(box: HTMLElement, options?: WholeItemsOptions): () => void;
