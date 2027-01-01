import type { Json, NotSecret } from './recording.js';
/** A key of the game's own whose values are real and must not be written: each is replaced, with its reason (K376). */
export type StandInField = NotSecret;
/** The keys a game named, each once and with its reason; a key without either is refused. */
export declare function keysOf(fields: readonly StandInField[], name?: string): ReadonlySet<string>;
export declare function fieldStandIns(fields: readonly StandInField[]): {
    readonly replace: <T extends Json>(value: T) => T;
};
