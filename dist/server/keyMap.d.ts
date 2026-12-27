/**
 * @file   src/server/keyMap.ts
 * @brief  The bounded key map the rate limiter and the failure brake share: its cap, the
 *         forgetting of idle keys and the pacing of the scans, written once.
 *
 * Responsibility: `KeyMap<V>` holds a value per key and at most `maxKeys` keys (100 000 by default).
 *                 Every 1000 events (`tick`) the keys idle for a whole window are forgotten; a key
 *                 that is not held comes in (`hasRoom`) while there is room, or after a scan for idle
 *                 keys, which runs at most once a tenth of the window; while every held key is
 *                 still active a newcomer is refused and never takes another key's place (a flood of
 *                 fresh keys neither grows the map, costs a scan per request, nor lifts another
 *                 key's count; someone who keeps 100 000 keys busy shuts out new ones). What is idle
 *                 is the owner's to say: `settle` gives the value to keep for a key at a time, or
 *                 `undefined` to forget it. A clock that is not finite is the owner's to refuse before
 *                 it calls `tick` or `hasRoom`. A `maxKeys` that is no whole number of at least 1
 *                 throws a `RangeError` that says so.
 * Depends on:     nothing
 * Source:         new in the kit: the bound ./rateLimit had (v0.8.0 pass) and ./failureBrake copied
 *                 by hand (ed3dfb9, 8ce8638); one place since the audit of 2026-12-26 (08-1, 08-2).
 */
export declare const MAX_KEYS = 100000;
export declare class KeyMap<V> {
    private readonly maxKeys;
    private readonly settle;
    private readonly held;
    private events;
    private fullScannedAt;
    constructor(maxKeys: number, settle: (value: V, at: number, windowMs: number) => V | undefined);
    get(key: string): V | undefined;
    has(key: string): boolean;
    set(key: string, value: V): void;
    delete(key: string): void;
    get size(): number;
    tick(at: number, windowMs: number): void;
    hasRoom(at: number, windowMs: number): boolean;
    private forgetIdle;
}
