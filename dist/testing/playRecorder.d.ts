import type { Page } from '@playwright/test';
import { type Json, type NotSecret } from './recording.js';
import { type StandInField } from './recordingStandIn.js';
/** What a screen needs to render: the props it is given and what the stores it reads hold. */
export interface RecordedScreen {
    readonly props: {
        readonly [key: string]: Json;
    };
    readonly state?: {
        readonly [key: string]: Json;
    };
}
/** Reads one screen from the page; `undefined` where the screen is not shown now. */
export type ScreenReader = (page: Page) => Promise<RecordedScreen | undefined>;
export interface ScreenRecorder {
    /** By the screen's name, the one the game's `ScreenMount` for it is registered under. */
    readonly screens: Readonly<Record<string, ScreenReader>>;
    /** The real names of the people the page shows now, in a fixed order: each becomes "Player N". */
    readonly names?: (page: Page) => Promise<readonly string[]>;
    /** Keys of the game's own that look like a secret but are none, each with its reason (K353). */
    readonly notSecret?: readonly NotSecret[];
    /**
     * Keys of the game's own whose values are real and secret (a seed, a commitment, a result's secret), each with its reason
     * (K376): every value under such a key is replaced by a stand-in of the same shape before anything is checked or
     * written, so the screen that shows it can be recorded. Every other key is checked as before.
     */
    readonly standIn?: readonly StandInField[];
}
export interface Recorder {
    /** Records the screens `page` shows now, for a viewer in `window`. */
    visit(page: Page, window: string): Promise<void>;
    /** The names of the files written so far. */
    readonly written: () => readonly string[];
    /** Throws what a visit refused (a secret, a wrong shape), by path, once the match is over. */
    assertClean(): void;
}
export declare function createRecorder(folder: string, registration: ScreenRecorder): Recorder;
