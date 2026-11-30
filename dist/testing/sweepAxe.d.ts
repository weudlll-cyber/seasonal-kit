/**
 * @file   src/testing/sweepAxe.ts
 * @brief  The sweep's axe: which rules run, and the one finding that is left out.
 *
 * Responsibility: `axeFinder(AxeBuilder)` makes the sweep's `axe` from a game's own
 *                 `@axe-core/playwright`: the WCAG 2 A and AA rules and the two landmark rules,
 *                 without the selectors a game excludes. Since v0.43.0 a `target-size` finding on
 *                 a control that the kit's open phone chat sheet lies over in part is left out: the
 *                 sheet takes part of it only while the chat is open, and the same control is
 *                 judged with the sheet closed. `underOpenSheet` runs in the page.
 * Depends on:     @playwright/test (types)
 * Source:         `axeFinder` moved from ./sweep (v0.43.0); seasonal-mini-games e2e/access.spec.ts
 *                 at 9e3c6f3 (the axe tags); the sheet's rule from Mini Games' report on v0.42.1.
 */
import type { Page } from '@playwright/test';
export type AxeFinder = (page: Page) => Promise<readonly string[]>;
export declare const AXE_TAGS: string[];
export declare const AXE_LANDMARK_RULES: string[];
interface AxeLike {
    options(run: {
        runOnly: {
            type: 'tag';
            values: string[];
        };
        rules: Record<string, {
            enabled: boolean;
        }>;
    }): AxeLike;
    exclude: (selector: string) => AxeLike;
    analyze: () => Promise<{
        violations: {
            id: string;
            nodes: {
                target: unknown[];
            }[];
        }[];
    }>;
}
export interface AxeFinderOptions {
    readonly exclude?: readonly string[];
}
export declare function underOpenSheet(selectors: readonly string[]): string[];
export declare function axeFinder(builder: new (input: {
    page: Page;
}) => AxeLike, options?: AxeFinderOptions): AxeFinder;
export {};
