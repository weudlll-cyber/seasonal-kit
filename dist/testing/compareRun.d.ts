interface Verdict {
    readonly screen: string;
    readonly size: string;
    readonly image?: string;
    readonly pixels?: number;
    readonly area?: string;
    readonly reason?: string;
}
export interface CompareResult {
    readonly changed: readonly Verdict[];
    readonly unchanged: readonly Verdict[];
    readonly notComparable: readonly Verdict[];
}
export declare function indexText(c: CompareResult, meta: {
    game: string;
    kit: string;
    base: string;
}): string;
export declare function compareCaptures(oldDir: string, newDir: string, outDir: string, meta: {
    game: string;
    kit: string;
    base: string;
}): CompareResult;
export {};
