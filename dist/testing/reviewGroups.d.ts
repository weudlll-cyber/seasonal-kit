/**
 * @file   src/testing/reviewGroups.ts
 * @brief  The differing pictures of a compare run put into groups of the same change (picture review, K379).
 *
 * Responsibility: a group is the pictures of one branch that differ on one screen, under one part of it, in one
 *                 kind of way (./reviewDifference), across every window, theme, root font and mode: one change a
 *                 person needs to look at once. `partUnder(parts, region, picture)` names the part: the smallest
 *                 marked part (a test id, `part:…` or `block:…`, ./captureParts) that holds the changed region,
 *                 else the marked part it overlaps most, else where the page has no marks the region's band
 *                 (`band:top`, `band:middle`, `band:bottom`), and `whole` where the region covers `WHOLE_SHARE` of
 *                 the picture. `groupResults(results)` makes the groups, sorted by screen, part and kind, each with a
 *                 stable id (the words of screen, part and kind, so a later run names the same change the same way)
 *                 and its members, the largest window first. A picture whose change fits no other group is a group
 *                 of one.
 * Depends on:     ./captureTake (`Part`), ./compareTakes (`Result`), ./reviewDifference
 * Source:         new in the kit (picture review, K379).
 */
import type { Part } from './captureTake.js';
import type { Result } from './compareTakes.js';
import type { Difference, Region } from './reviewDifference.js';
export interface Picture {
    readonly width: number;
    readonly height: number;
}
export interface Member {
    readonly size: string;
    readonly scheme: string;
    readonly mode: string;
    readonly pixels: number;
    readonly image: string;
    readonly take: string;
    readonly file: string;
    readonly region: Region;
    readonly key: string;
}
export interface Group {
    readonly id: string;
    readonly take: string;
    readonly screen: string;
    readonly part: string;
    readonly difference: Difference;
    readonly members: readonly Member[];
}
export declare function partUnder(parts: readonly Part[] | undefined, region: Region, picture: Picture): string;
export declare const windowOf: (size: string) => {
    width: number;
    height: number;
};
export declare const placeOf: (r: Pick<Result, "take" | "screen" | "size" | "scheme" | "mode">) => string;
export declare function groupResults(results: readonly Result[]): Group[];
