/**
 * @file   src/testing/compareTypes.ts
 * @brief  The types of a compare run's verdict: a take, a result, the night, the verdict (test tools, step 2).
 *
 * Responsibility: the shapes `compareTakes` writes into `verdict.json` and the picture review reads
 *                 (./reviewFile, ./reviewGroups, ./reviewCheck), in one file so that the review does not import the
 *                 compare and the compare the review (no circular import). Types only, no code.
 * Depends on:     ./reviewDifference (types)
 * Source:         moved out of `compareTakes.ts` (picture review, K379).
 */
import type { Difference, Region } from './reviewDifference.js';
export interface Take {
    readonly label: string;
    readonly dir: string;
}
export type Kind = 'changed' | 'unchanged' | 'notComparable';
export interface Result {
    readonly take: string;
    readonly screen: string;
    readonly size: string;
    readonly scheme: string;
    readonly mode: string;
    readonly kind: Kind;
    readonly pixels?: number;
    readonly area?: string;
    readonly image?: string;
    readonly region?: Region;
    readonly difference?: Difference;
    readonly part?: string;
    readonly group?: string;
    readonly reason?: string;
}
export interface Night {
    readonly new: readonly string[];
    readonly gone: readonly string[];
    readonly stayed: readonly string[];
}
export interface Verdict {
    readonly base: string;
    readonly takes: readonly string[];
    readonly results: readonly Result[];
    readonly review?: {
        readonly groups: number;
    };
    readonly night?: Night;
}
