import { type RateRuleSource } from './rateLimit.js';
export interface Attempt {
    failed(): void;
    passed(): void;
}
export declare class FailureBrake {
    private readonly now;
    private readonly slots;
    private readonly rule;
    constructor(rule: RateRuleSource, now?: () => number, maxKeys?: number);
    private hold;
    private recent;
    private full;
    /** True while `limit` failures or attempts are inside the window: refuse before checking. */
    braked(key: string): boolean;
    /** One attempt for the key, holding a slot until it is ended; null while the key is braked. */
    reserve(key: string): Attempt | null;
    /** Counts one failed sign-in for the key (a success is never counted). */
    failed(key: string): void;
    get size(): number;
}
