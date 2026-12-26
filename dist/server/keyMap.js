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
// How many keys a map holds at most by default.
export const MAX_KEYS = 100_000;
// Idle keys are forgotten every this many events.
const SWEEP_EVERY = 1000;
// A full map is scanned at most once in a tenth of the window.
const SCAN_FRACTION = 10;
export class KeyMap {
    maxKeys;
    settle;
    held = new Map();
    events = 0;
    // When a full map was last scanned for idle keys.
    fullScannedAt = Number.NEGATIVE_INFINITY;
    constructor(maxKeys, 
    // The value to keep for a key at time `at` (a window `windowMs` long), `undefined` to forget it.
    settle) {
        this.maxKeys = maxKeys;
        this.settle = settle;
        if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) {
            throw new RangeError('maxKeys, the key cap, is a whole number of keys, at least 1');
        }
    }
    get(key) {
        return this.held.get(key);
    }
    has(key) {
        return this.held.has(key);
    }
    set(key, value) {
        this.held.set(key, value);
    }
    delete(key) {
        this.held.delete(key);
    }
    // How many keys are held (tests watch the forgetting).
    get size() {
        return this.held.size;
    }
    // One event (a request, a failure): every 1000th forgets the idle keys.
    tick(at, windowMs) {
        if ((this.events += 1) % SWEEP_EVERY === 0)
            this.forgetIdle(at, windowMs);
    }
    // Whether a key that is not held can be taken in: there is room, or a scan (at most once a tenth
    // of the window) made some. Full of active keys, it cannot.
    hasRoom(at, windowMs) {
        if (this.held.size < this.maxKeys)
            return true;
        if (at - this.fullScannedAt >= windowMs / SCAN_FRACTION) {
            this.fullScannedAt = at;
            this.forgetIdle(at, windowMs);
        }
        return this.held.size < this.maxKeys;
    }
    forgetIdle(at, windowMs) {
        for (const [key, value] of [...this.held]) {
            const kept = this.settle(value, at, windowMs);
            if (kept === undefined)
                this.held.delete(key);
            else
                this.held.set(key, kept);
        }
    }
}
