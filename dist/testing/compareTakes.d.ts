import type { Difference, Region } from './reviewDifference.js';
export interface Take {
    readonly label: string;
    readonly dir: string;
}
type Kind = 'changed' | 'unchanged' | 'notComparable';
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
export declare function compareNights(before: Verdict, now: Verdict): Night;
export declare function readVerdict(dir: string): Verdict;
export declare function verdictText(v: Verdict): string;
export declare function compareTakes(takes: readonly Take[], out: string, before?: Verdict): Verdict;
export {};
