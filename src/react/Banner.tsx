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

import { ActionButton } from './ActionButton.js';

export type BannerTone = 'info' | 'warning' | 'error';

export interface BannerProps {
  readonly tone: BannerTone;
  readonly children: ReactNode;
  // One button after the sentence; `run` may return a promise.
  readonly action?: { readonly label: string; readonly run: () => unknown };
  // Shows a close button; the caller removes the banner when it is pressed.
  readonly onClose?: () => void;
  // A line that stands on the page from the start (a notice in a form, a state the reader asked for) is not news: with
  // `announce={false}` it has no live role, so a screen reader does not read it out when the page opens (K339). The
  // default is a live banner, as before.
  readonly announce?: boolean;
  // A class of the project's own, after the kit's (a place, a margin); the tone and the look stay the kit's.
  readonly className?: string;
  // The project's own test id and hover title, on the banner itself (K350).
  readonly 'data-testid'?: string;
  readonly title?: string;
}

// What a screen reader hears before the sentence, where the colour is no sign for it.
const LEAD: Readonly<Record<BannerTone, string>> = {
  info: '',
  warning: 'Warning: ',
  error: 'Error: ',
};

// The live role of a banner that is news: an error at once, the others when the reader is free; none where static.
function roleOf(p: BannerProps): 'alert' | 'status' | undefined {
  if (p.announce === false) return undefined;
  return p.tone === 'error' ? 'alert' : 'status';
}

export function Banner(p: BannerProps): ReactElement {
  const { action } = p;
  return (
    <div
      className={['sk-banner', `sk-banner--${p.tone}`, p.className].filter(Boolean).join(' ')}
      role={roleOf(p)}
      data-testid={p['data-testid']}
      title={p.title}
      data-sk-block="banner"
    >
      <p className="sk-banner-text">
        <span className="sk-visually-hidden">{LEAD[p.tone]}</span>
        {p.children}
      </p>
      {action === undefined ? null : (
        <ActionButton tone="primary" action={() => Promise.resolve(action.run())}>
          {action.label}
        </ActionButton>
      )}
      {p.onClose === undefined ? null : (
        <button
          type="button"
          className="sk-btn sk-banner-close"
          aria-label="Close"
          onClick={p.onClose}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
            <path
              d="M6 6l12 12M18 6L6 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
