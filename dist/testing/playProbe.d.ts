/**
 * @file   src/testing/playProbe.ts
 * @brief  One role in one window of a played match: its probe pass, its pictures, its motion.
 *
 * Responsibility: `viewerOf(page, at, declared)` is ./playLoop's `Viewer` on a real page. A pass is
 *                 the sweep's probe (./probe, the same in-page source) without its wait for motion,
 *                 so the match is not held up: it says whether something moved instead. Its checks
 *                 run in slices with the page free between them (since v0.62.1); each check puts
 *                 back what it flips before the next, and is timed in the page. A page or box scrollbar is
 *                 noted as a finding of its own. A picture is the page as it renders, animations
 *                 running, nothing masked, at the window's pixel ratio (the compare tool's
 *                 screenshot).
 * Depends on:     ./compareCapture, ./playLoop (types), ./probe, ./probeBase (types), ./sweepMotion;
 *                 @playwright/test (types)
 * Source:         new in the kit (owner decision of 2026-12-12).
 */
import type { Page } from '@playwright/test';
import type { Seen, Viewer } from './playLoop.js';
import { type Found, type IntendedOverlap, type ProbeDeclarations } from './probe.js';
import type { Base, Steps } from './probeBase.js';
export interface PlayDeclared extends ProbeDeclarations {
    readonly overlaps?: readonly IntendedOverlap[];
}
export declare function scrollbars(b: Base): Steps<string[]>;
export declare function passSource(declared: string): string;
interface Pass {
    readonly found: Found;
    readonly bars: readonly string[];
    readonly parts: Record<string, number>;
    readonly ms: number;
}
export declare function findingsOf(pass: Pick<Pass, 'found' | 'bars'>): Seen[];
export declare function viewerOf(page: Page, at: {
    readonly role: string;
    readonly window: string;
}, declared?: PlayDeclared): Viewer;
export {};
