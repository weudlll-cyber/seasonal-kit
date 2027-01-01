/**
 * @file   src/testing/recording.ts
 * @brief  The screen bench's recording: a versioned JSON snapshot of what a screen needs to render (K308), the
 *         format the game recorder writes (K319) and the bench reads.
 *
 * Responsibility: `standIns()` is the table that replaces a game's real names with stable stand-ins ("Player 1", in the
 *                 order the names are first met) in everything a recording holds; `ScreenMount` is the contract a game
 *                 meets so the bench can draw its screens: one function for a screen, the recording in, the element out.
 *                 `parseRecording` reads a recording and refuses what is not one: a version it does not read, a wrong
 *                 shape, a value that is not JSON, and anything that looks like a secret (a key named `password`,
 *                 `token`, `cookie`..., an e-mail address, an address with a password in it, a long token-like string).
 *                 A refusal names the path of the value, never the value. A recording holds the props of the screen and
 *                 the state of the stores it reads, nothing else; a player is a stand-in ("Player 1"), never a real
 *                 name (`standIns` replaces names in what a game recorder writes; this file checks what it can). A
 *                 game may name a key of its own that is no secret (`NotSecret`: the exact key and a reason, K353).
 * Depends on:     nothing
 * Used by:        ./playRecorder.ts, ../../showcase/bench, tests/bench-recording.test.ts
 * Source:         new in the kit (K308, the screen bench; moved here from showcase/bench for K319).
 */
export type Json = null | boolean | number | string | readonly Json[] | {
    readonly [key: string]: Json;
};
/** The recording's one version so far. A reader of a later version refuses an earlier reader's file and the other way round. */
export declare const RECORDING_VERSION = 1;
export interface Recording {
    readonly version: typeof RECORDING_VERSION;
    /** The name the bench's registry knows the screen by. */
    readonly screen: string;
    /** What the screen is given. */
    readonly props: {
        readonly [key: string]: Json;
    };
    /** What the stores it reads hold. */
    readonly state: {
        readonly [key: string]: Json;
    };
}
/**
 * A key of a game's own that the checks would take for a secret by its name or its value but that is none (K353): a
 * `secret` that is the name of a game mode, a `commitment` that is a public hash. The reason is required and is kept
 * with the game's registration; the key is exact (not a pattern) and exempts only its own name and a string it holds.
 */
export interface NotSecret {
    readonly key: string;
    readonly reason: string;
}
/**
 * A recording read from parsed JSON, or an error that names what is wrong and where.
 * @throws Error
 */
export declare function parseRecording(raw: unknown, name?: string, notSecret?: readonly NotSecret[]): Recording;
/**
 * What a game exports so the bench can draw one of its screens: the recording in, the element out. The kit cannot import
 * game code, so the game gives one such function for each screen name it records (`{ 'result': (r) => <Result {...r.props} /> }`).
 * `Element` is the game's own React element type; the kit never reads it.
 */
export type ScreenMount<Element = unknown> = (recording: Recording) => Element;
/**
 * A table of stand-ins for real names. A name gets "Player N" in the order it is first met, for the whole table's life,
 * so the same person is the same stand-in in every recording of a run. `replace` swaps every whole-word occurrence of
 * every name met so far, in every string of a value, longest name first (a name that holds another is not half replaced).
 */
export declare function standIns(): {
    readonly meet: (names: readonly string[]) => void;
    readonly replace: <T extends Json>(value: T) => T;
};
