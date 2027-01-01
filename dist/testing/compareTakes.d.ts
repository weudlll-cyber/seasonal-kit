import type { Night, Take, Verdict } from './compareTypes.js';
export type { Night, Result, Take, Verdict } from './compareTypes.js';
export declare function compareNights(before: Verdict, now: Verdict): Night;
export declare function readVerdict(dir: string): Verdict;
export declare function verdictText(v: Verdict): string;
export declare function compareTakes(takes: readonly Take[], out: string, before?: Verdict): Verdict;
