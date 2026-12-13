/**
 * @file   src/testing/playLoop.ts
 * @brief  Following one played match (K171): when to probe, when to take a picture, what to keep.
 *
 * Responsibility: `playLoop(viewers, match, timing, clock)` follows the match until its last phase
 *                 has stood for `endMs`, or `maxMs` pass (then a finding says so). Each viewer (one
 *                 role in one window) is probed before the match starts (the lobby), at every change of
 *                 phase and every `probeMs`; the
 *                 rhythm is counted from the schedule, not from the end of a pass, so a slow pass
 *                 does not stretch it. A finding is kept once per viewer, kind and place (its words
 *                 without names and numbers), with the match time of its first sight and a picture;
 *                 one seen only while something moved says so until it is seen at rest. Pictures: at
 *                 every change of phase, and at the end of each phase the last one taken before the
 *                 change (one is held per viewer, taken every `holdMs`). Where a part starts to
 *                 carry `data-sk-motion`, a short frame sequence is taken beside the loop. A phase the script names
 *                 and the match never showed is a finding. The browser is behind `Viewer` and the
 *                 time behind `Clock`, so the rhythm is tested with a fake match.
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
export interface Seen {
    readonly kind: string;
    readonly what: string;
}
export interface Look {
    readonly findings: readonly Seen[];
    readonly moving: boolean;
    readonly ms: number;
    readonly parts: Readonly<Record<string, number>>;
}
export interface Viewer {
    readonly role: string;
    readonly window: string;
    look(): Promise<Look>;
    picture(): Promise<Buffer>;
    moves(): Promise<boolean>;
}
export interface Match {
    start(): Promise<void>;
    phase(): Promise<string>;
    readonly phases: readonly string[];
}
export interface Timing {
    readonly probeMs: number;
    readonly tickMs: number;
    readonly holdMs: number;
    readonly endMs: number;
    readonly maxMs: number;
}
export declare const TIMING: Timing;
export interface Clock {
    now(): number;
    sleep(ms: number): Promise<void>;
}
interface At {
    readonly role: string;
    readonly window: string;
    readonly phase: string;
    readonly at: number;
}
export interface Finding extends At, Seen {
    readonly moving: boolean;
    readonly picture: Buffer;
}
export interface PhasePicture extends At {
    readonly when: 'change' | 'end';
    readonly picture: Buffer;
}
export interface Frames extends At {
    readonly pictures: readonly Buffer[];
}
export interface Cost {
    readonly window: string;
    readonly ms: number;
    readonly total: number;
    readonly slowest: string;
}
export interface PlayRecord {
    readonly findings: Finding[];
    readonly pictures: PhasePicture[];
    readonly frames: Frames[];
    readonly costs: Cost[];
    readonly phases: string[];
}
export declare const placeOf: (what: string) => string;
export declare function playLoop(viewers: readonly Viewer[], match: Match, timing: Timing, clock: Clock): Promise<PlayRecord>;
export {};
