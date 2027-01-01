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

// The game's own marks, on the block's outer element (K350): a test id, a class after the kit's, a hover title.
interface LoadMarks {
  readonly 'data-testid'?: string;
  readonly className?: string;
  readonly title?: string;
}

const marks = (
  p: LoadMarks,
  base: string,
): { className: string; 'data-testid'?: string | undefined; title?: string | undefined } => ({
  className: [base, p.className].filter(Boolean).join(' '),
  'data-testid': p['data-testid'],
  title: p.title,
});

export type LoadStateProps = LoadMarks &
  (
    | {
        readonly status: 'loading';
        readonly skeleton?: boolean;
        // The game's own sentence ("Loading the match…"); without it "Loading…".
        readonly children?: ReactNode;
      }
    | { readonly status: 'empty' | 'unavailable'; readonly children: ReactNode }
    | {
        readonly status: 'failed';
        readonly children: ReactNode;
        readonly onRetry: () => void;
        // The retry button's words; without them "Try again".
        readonly retryLabel?: string;
      }
  );

export function LoadState(p: LoadStateProps): ReactElement {
  if (p.status === 'loading') {
    const loading = p.children ?? 'Loading…';
    return (
      <div
        {...marks(p, 'sk-load-state')}
        role="status"
        aria-busy="true"
        data-sk-block="load-state"
        data-sk-state="loading"
      >
        {p.skeleton === true ? (
          <>
            <span className="sk-load-skeleton" aria-hidden="true" />
            <span className="sk-visually-hidden">{loading}</span>
          </>
        ) : (
          loading
        )}
      </div>
    );
  }
  if (p.status === 'failed') {
    return (
      <div
        {...marks(p, 'sk-load-state sk-load-state--failed')}
        role="alert"
        data-sk-block="load-state"
        data-sk-state="failed"
      >
        <span className="sk-load-text">{p.children}</span>
        <button type="button" className="sk-btn" onClick={p.onRetry}>
          {p.retryLabel ?? 'Try again'}
        </button>
      </div>
    );
  }
  return (
    <p {...marks(p, 'sk-load-state')} data-sk-block="load-state" data-sk-state={p.status}>
      {p.children}
    </p>
  );
}
