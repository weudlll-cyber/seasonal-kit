import type { Page } from '@playwright/test';
import { type Size } from './screens.js';
import type { SweepScreen } from './sweep.js';
export declare const COMPARE_INSTANT = "2026-01-15T12:00:00.000Z";
export declare const instantAfter: (advanceMs: number) => Date;
export declare const COMPARE_SIZES: readonly Size[];
export declare const pictureOf: (page: Page, options?: Parameters<Page["screenshot"]>[0]) => Promise<Buffer>;
export interface CaptureEntry {
    readonly screen: string;
    readonly size: string;
    readonly file: string;
    readonly notComparable?: string;
}
export interface CaptureOptions {
    readonly out: string;
    readonly sizes?: readonly Size[];
    readonly settleMs?: number;
    readonly idleMs?: number;
}
export declare function captureScreens(page: Page, screens: readonly SweepScreen[], options: CaptureOptions): Promise<CaptureEntry[]>;
