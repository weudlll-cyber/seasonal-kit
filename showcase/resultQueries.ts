/**
 * @file   showcase/resultQueries.ts
 * @brief  The widths at which css/frames.css changes the result frame, as numbers a spec can use.
 *
 * Responsibility: the container queries of the result frame (`sk-result`), in rem unless a px is
 *                 named: under `HEAD_ONE_COLUMN_REM` wide the proof goes under the headline; under
 *                 `GROWS.narrow`, or under `GROWS.mid` and over `GROWS.midOver` px, or under
 *                 `GROWS.wide` and over `GROWS.wideOver` px, the first part grows with its content
 *                 (an accepted scroll, K138). ./resultBox.spec.ts reads them; tests/result-queries.test.ts
 *                 reads the same numbers out of the CSS, so a change of the CSS fails there and not
 *                 in a browser run only. Never shipped.
 * Source:         new in the kit (audit 2026-12-26, 06-14: the spec held the numbers as literals).
 */
export const HEAD_ONE_COLUMN_REM = 42;

export const GROWS = { narrow: 16, mid: 21, midOver: 340, wide: 50, wideOver: 801 } as const;
