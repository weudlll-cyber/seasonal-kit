/**
 * @file   src/px.ts
 * @brief  A CSS length as a number of px: the one helper the kit's parts share (v0.67.1).
 *
 * Responsibility: `px(value)` reads a computed length (`'12.5px'`, an attribute's text) as a number, and 0 for
 *                 anything that is none (`''`, `'auto'`, `'normal'`). It was copied in six parts before.
 * Used by:        ./foldHeadings, ./leastRows, ./scrollMore, ./sheetLeast, ./react/resultFloors, ./react/useResultBox
 * Source:         new in the kit (the copies were Cases' and Mini Games' own helpers).
 */
export const px = (value: string): number => Number.parseFloat(value) || 0;
