export interface Seen {
    readonly kind: string;
    readonly what: string;
}
export interface Look {
    readonly findings: readonly Seen[];
    readonly moving: boolean;
    readonly picture?: Buffer;
    readonly ms: number;
    readonly parts: Readonly<Record<string, number>>;
}
export interface Viewer {
    readonly role: string;
    readonly window: string;
    look(): Promise<Look>;
    picture(): Promise<Buffer>;
    moves(): Promise<boolean>;
    visit?(phase: string): Promise<void>;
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
export declare const SLICE_BUDGET_MS = 50;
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
interface PhasePicture extends At {
    readonly when: 'change' | 'end';
    readonly picture: Buffer;
}
interface Frames extends At {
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
export declare function playLoop(viewers: readonly Viewer[], match: Match, timing: Timing, clock: Clock): Promise<PlayRecord>;
export {};
