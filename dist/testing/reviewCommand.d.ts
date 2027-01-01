export declare const reviewUsage: string;
type Say = (line: string) => void;
export declare function runReview(argv: readonly string[], say: Say): number;
export {};
