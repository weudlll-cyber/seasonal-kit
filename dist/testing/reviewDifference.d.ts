/**
 * @file   src/testing/reviewDifference.ts
 * @brief  The kind of a difference between two pictures of one screen: size, tone, shift or shape (picture review).
 *
 * Responsibility: `classify(a, b, box)` says what kind of change the differing region is, so that the review
 *                 (./reviewGroups) puts the changes of one kind in one group across windows, themes and root fonts:
 *                 `size`   the two pictures are not the same size (the page grew or shrank);
 *                 `tone`   pixels differ, but none by more than `TONE_MAX` of 255 in a channel: a ground, a frame
 *                          colour, a shade;
 *                 `shift`  the content is the same and has moved: at least `SHIFT_SHARE` of the edge points of the
 *                          old picture's region are found again in the new one, moved by up to `SHIFT_MAX` pixels
 *                          along one axis;
 *                 `shape`  anything else (a line appeared, a piece of text changed, an element went).
 *                 The numbers are the tool's, named here and in docs/tools/capture-compare.md; the shift test looks at
 *                 at most `SAMPLES` edge points, so it costs the same for a small region and a whole page.
 * Depends on:     ./png (`Raster`)
 * Source:         new in the kit (picture review, K379).
 */
import type { Raster } from './png.js';
export type Difference = 'size' | 'tone' | 'shift' | 'shape';
export interface Region {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}
export declare function classify(a: Raster, b: Raster, region: Region): Difference;
