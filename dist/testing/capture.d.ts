import type { Page } from '@playwright/test';
import { type Fixtures } from './captureDeterminism.js';
import { type TakeEntry } from './captureTake.js';
import { type Size, type Theme } from './screens.js';
import type { SweepScreen } from './sweep.js';
export interface CaptureScreen extends SweepScreen {
    readonly openEmbedded?: (page: Page) => Promise<void>;
    readonly scrollTo?: string;
}
export declare const TAKE_SIZES: readonly Size[];
export declare const SCHEMES: readonly Theme[];
export interface CaptureOptions {
    readonly out: string;
    readonly sizes?: readonly Size[];
    readonly schemes?: readonly Theme[];
    readonly seed?: number;
    readonly fixtures?: Fixtures;
    readonly only?: readonly string[];
    readonly settleMs?: number;
    readonly idleMs?: number;
}
export declare const pictureOf: (page: Page, options?: Parameters<Page["screenshot"]>[0]) => Promise<Buffer>;
export declare function capture(page: Page, screens: readonly CaptureScreen[], options: CaptureOptions): Promise<TakeEntry[]>;
