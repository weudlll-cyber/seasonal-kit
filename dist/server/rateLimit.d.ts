export interface RateRule {
    readonly limit: number;
    readonly windowMs: number;
}
export interface RateDecision {
    readonly allowed: boolean;
    readonly retryAfterMs: number;
}
export declare function ruleOf(read: unknown): RateRule | null;
export type RateRuleSource = RateRule | (() => RateRule);
export declare function ruleReader(source: RateRuleSource, error: string): () => RateRule;
export declare class RateLimiter {
    private readonly now;
    private readonly buckets;
    private readonly ruleNow;
    constructor(source: RateRuleSource, now?: () => number, maxKeys?: number);
    private bucketOf;
    take(key: string): RateDecision;
    get size(): number;
}
