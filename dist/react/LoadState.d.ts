/**
 * @file   src/react/LoadState.tsx
 * @brief  What a list or a page shows while it has nothing to show: loading, empty, unavailable, failed (K263).
 *
 * Responsibility: one line (or one skeleton row) in the place of the content, one look for all
 *                 (../../css/blocks.css, `sk-load-state`):
 *                 - `loading`: `aria-busy`, a status, the short word "Loading…" or, with `skeleton`, one
 *                   skeleton row that a screen reader still reads as "Loading…";
 *                 - `empty`: the caller's sentence for a list with nothing in it yet;
 *                 - `unavailable`: the caller's sentence for something that is not offered (switched off,
 *                   not for this account);
 *                 - `failed`: the error sentence (an alert) and "Try again", which calls the caller's
 *                   `onRetry`.
 *                 The sentences are the project's; the block adds only "Loading…" and "Try again", and a
 *                 project may give both its own words (`children` of a loading state, `retryLabel`, K347).
 *                 Pairs with ./useLoad, whose `kind` and `error` and `retry` fit it, and which a project
 *                 may leave for its own data hook. At least one line high, 44 px with its retry button.
 * Depends on:     react
 * Source:         seasonal-entertainment client/src/pages/InfoPage.jsx and InfoIndexPage.jsx ("No pages
 *                 yet.", the error line, the missing page) and seasonal-cases apps/web (its boards'
 *                 loading and retry) at origin/master: the same four states written by hand in each.
 */
import type { ReactElement, ReactNode } from 'react';
interface LoadMarks {
    readonly 'data-testid'?: string;
    readonly className?: string;
    readonly title?: string;
}
export type LoadStateProps = LoadMarks & ({
    readonly status: 'loading';
    readonly skeleton?: boolean;
    readonly children?: ReactNode;
} | {
    readonly status: 'empty' | 'unavailable';
    readonly children: ReactNode;
} | {
    readonly status: 'failed';
    readonly children: ReactNode;
    readonly onRetry: () => void;
    readonly retryLabel?: string;
});
export declare function LoadState(p: LoadStateProps): ReactElement;
export {};
