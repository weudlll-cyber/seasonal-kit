/**
 * @file   src/scrollFloor.ts
 * @brief  Which scrolling box takes the kit's least height (v0.63.0, BACKLOG 165).
 *
 * Responsibility: `keepFloor(box, overflows)` sets `data-sk-floor` where ../css/scroll-box.css is to
 *                 keep a box at one row above its strip: only a box with no least height of its own
 *                 (none, or 0, as a flex layout often writes it), so a game's larger floor is never
 *                 replaced, and only where the box still scrolls at that height, so content shorter
 *                 than a row cannot switch it on and off. `floorIsOff(box)` says, inside a size
 *                 observer's delivery, whether the mark no longer fits the box. Used by ./scrollMore.
 * Depends on:     nothing
 * Source:         new in the kit.
 */
export declare const floorIsOff: (box: HTMLElement) => boolean;
export declare function keepFloor(box: HTMLElement, overflows: () => boolean): void;
