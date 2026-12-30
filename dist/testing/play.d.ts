import type { Browser, BrowserContextOptions, Page } from '@playwright/test';
import { type GameConfig } from './gameConfig.js';
import { type Finding, type Timing } from './playLoop.js';
import { type ScreenRecorder } from './playRecorder.js';
import { type PlayDeclared } from './playProbe.js';
import { type PlayWindow } from './playWindows.js';
export type PlayPages = Readonly<Record<string, Page>>;
export interface PlayRole {
    readonly name: string;
    open(page: Page, window: PlayWindow): Promise<void>;
}
export interface PlayScript {
    readonly game: string;
    readonly roles: readonly PlayRole[];
    readonly phases: readonly string[];
    start(pages: PlayPages): Promise<void>;
    phase(pages: PlayPages): Promise<string>;
    readonly declared?: PlayDeclared;
}
export interface PlayOptions {
    readonly windows?: readonly PlayWindow[];
    readonly context?: BrowserContextOptions;
    readonly out?: string;
    readonly timing?: Partial<Timing>;
    readonly config?: GameConfig;
    readonly summaryLines?: () => readonly string[];
    readonly screens?: ScreenRecorder;
}
export interface PlayResult {
    readonly folder: string;
    readonly findings: readonly Finding[];
}
export declare function playOutFolder(options?: Pick<PlayOptions, 'out' | 'config'>): string;
export declare function playFolder(game: string, out: string): string;
export declare function playMatch(browser: Browser, script: PlayScript, options?: PlayOptions): Promise<PlayResult>;
