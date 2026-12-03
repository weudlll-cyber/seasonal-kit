import type { Page } from '@playwright/test';
import { type Size } from './screens.js';
import type { SweepScreen } from './sweep.js';
export declare const COMPARE_SIZES: readonly Size[];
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
}
export declare function captureScreens(page: Page, screens: readonly SweepScreen[], options: CaptureOptions): Promise<CaptureEntry[]>;
