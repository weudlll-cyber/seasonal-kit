/**
 * @file   src/react/Banner.tsx
 * @brief  The page-wide banner: "a new version is available", "your sign-in has ended" (K263).
 *
 * Responsibility: one full-width row of the page, tone `info`, `warning` or `error`, with the project's
 *                 sentence, at most one action button (run through ./ActionButton: busy, its refusal
 *                 under it; "Reload", "Sign in") and an optional close button (`onClose`; the caller
 *                 drops the banner). An error is announced at once (`role="alert"`), the others when the
 *                 reader is free (`role="status"`); `announce={false}` is the static form with no role, and `className`
 *                 adds the project's own class (K339). The tone is in the edge and the ground (kit tokens,
 *                 light and dark) and, for a warning and an error, in a word read out first, so colour is
 *                 never the only sign. Never under 44 px high, the row as wide as its place
 *                 (../../css/blocks.css, `sk-banner`). The caller decides when it shows: the banner holds
 *                 no timers and asks no server.
 * Depends on:     react, ./ActionButton
 * Source:         seasonal-entertainment client/src/app/UpdateNotice.jsx, LazyBoundary.jsx and
 *                 client/src/session/SessionEndedNotice.jsx (with SiteBanner.css) at origin/master:
 *                 the same row built three times.
 */
import type { ReactElement, ReactNode } from 'react';
export type BannerTone = 'info' | 'warning' | 'error';
export interface BannerProps {
    readonly tone: BannerTone;
    readonly children: ReactNode;
    readonly action?: {
        readonly label: string;
        readonly run: () => unknown;
    };
    readonly onClose?: () => void;
    readonly announce?: boolean;
    readonly className?: string;
    readonly 'data-testid'?: string;
    readonly title?: string;
}
export declare function Banner(p: BannerProps): ReactElement;
