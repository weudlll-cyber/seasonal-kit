/**
 * @file   src/px.ts
 * @brief  A CSS length as a number of px: the one helper the kit's parts share (v0.67.1).
 *
 * Responsibility: `px(value)` reads a computed length (`'12.5px'`, an attribute's text) as a number, and 0 for
 *                 anything that is none (`''`, `'auto'`, `'normal'`). It was copied in six parts before.
 *                 `runsOver(content, box)` is whether a box's content is over it by more than a pixel of rounding.
 * Used by:        ./foldHeadings, ./leastRows, ./scrollMore, ./sheetLeast, ./contentBelow (also `runsOver`),
 *                 ./react/resultFloors, ./react/useResultBox, ./react/useLongWords and ./react/useScrollTabStop (`runsOver`)
 * Source:         new in the kit (the copies were Cases' and Mini Games' own helpers).
 */
export const px = (value: string): number => Number.parseFloat(value) || 0;

// A pixel of rounding is no overflow: a box's content is over it only by more than this (audit
// 2026-12-26, 08-5; the scroll tab stop, the long words and the content below a box ask the same).
const RUNS_OVER_PX = 1;

export const runsOver = (content: number, box: number): boolean => content > box + RUNS_OVER_PX;
