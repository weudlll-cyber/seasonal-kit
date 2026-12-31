import type { Finding } from './playLoop.js';
export type Known = Omit<Finding, 'picture'>;
export interface Run {
    readonly watched: readonly string[];
    readonly phases: readonly string[];
    readonly findings: readonly Known[];
}
interface Differences {
    readonly new: readonly Known[];
    readonly gone: readonly Known[];
    readonly stayed: readonly Known[];
}
export interface Comparison extends Differences {
    readonly moving: Differences;
}
export declare const viewerKey: (f: {
    readonly role: string;
    readonly window: string;
}) => string;
export type Match = 'place' | 'family';
export declare function matchOf(asked: string | undefined): Match;
export declare function keyOf(f: Known, rows: ReadonlySet<string>, by?: Match): string;
export declare function compareRuns(before: Run, now: Run, by?: Match): Comparison;
export type PictureLink = (f: Known) => string | undefined;
export declare function basisOf(branch: string, against: string, by: Match): string;
export declare function compareText(c: Comparison, basis: string, previous: boolean, link?: PictureLink): string;
export declare function branchOf(from: string): string;
export declare const HISTORY = "history";
export declare function runsIn(folder: string, branch: string): {
    last: () => Run | undefined;
    keep: (run: Run) => void;
};
export {};
