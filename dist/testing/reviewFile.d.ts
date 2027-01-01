import type { Result, Take } from './compareTakes.js';
import { type Member } from './reviewGroups.js';
export declare const VERDICTS: readonly ["the kit's look", "wanted change", "fault"];
export type ReviewVerdict = (typeof VERDICTS)[number];
export interface ReviewGroup {
    readonly id: string;
    readonly take: string;
    readonly screen: string;
    readonly part: string;
    readonly difference: string;
    readonly count: number;
    readonly signature: string;
    readonly sheets: readonly string[];
    readonly full: readonly string[];
    readonly members: readonly Member[];
    readonly verdict: ReviewVerdict | '';
    readonly why: string;
}
export interface Review {
    readonly version: 1;
    readonly base: string;
    readonly groups: readonly ReviewGroup[];
}
export declare function reviewText(review: Review): string;
export declare function saveReview(out: string, review: Review): void;
export declare function writeReview(takes: readonly Take[], results: readonly Result[], out: string): {
    review: Review;
    groupOf: ReadonlyMap<string, string>;
};
