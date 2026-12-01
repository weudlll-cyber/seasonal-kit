/**
 * @file   src/testing/sweepShare.ts
 * @brief  One setup for several screens of a sweep (since v0.47.0): one match played, its screens
 *         looked at from it.
 *
 * Responsibility: `sharedSetup(run, { perSize })` makes a handle; screens that carry the same
 *                 handle (`SweepScreen.shared`) are looked at one after another from one run of
 *                 it, wherever the first of them stands in the walk. With `perSize` it runs before
 *                 each window size's looks, as a screen's own `setupPerSize` does, and every
 *                 member screen is looked at in those looks before the next size. A screen has
 *                 either its own `setup` or a shared one. `unitsOf` is the walk's order: a unit is
 *                 one screen with no handle, or all the screens of one handle; `setupGroups`
 *                 divides the looks a setup serves, all of them or each size's (moved here from
 *                 ./sweep).
 * Source:         new in the kit (owner's request of 2026-11-27: a match is played once and its
 *                 result, its recap and its history are looked at from it).
 */
import type { Page } from '@playwright/test';
import type { Size } from './screens.js';
export interface SharedSetup {
    readonly run: (page: Page) => Promise<void>;
    readonly perSize: boolean;
}
export declare function sharedSetup(run: (page: Page) => Promise<void>, options?: {
    readonly perSize?: boolean;
}): SharedSetup;
interface Shareable {
    readonly name: string;
    readonly setup?: unknown;
    readonly setupPerSize?: boolean;
    readonly shared?: SharedSetup;
}
export declare function unitsOf<S extends Shareable>(screens: readonly S[]): (readonly S[])[];
export declare function setupGroups<L extends {
    readonly size: Size;
}>(perSize: boolean, looks: readonly L[]): (readonly L[])[];
export {};
