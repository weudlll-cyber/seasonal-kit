/**
 * @file   src/react/useLoad.ts
 * @brief  React hook: loads one thing and keeps a failure as a sentence to show and a way to try again (K263).
 *
 * Responsibility: `useLoad(fetcher, key?)` calls `fetcher` once on mount, again whenever `key` changes and
 *                 again on `retry()`. It gives `{ kind: 'loading' }` until the answer, then
 *                 `{ kind: 'ready', value }` or `{ kind: 'failed', error }`, `error` being the plain
 *                 sentence of ./useAction's `sentenceOf` (status 0: "the server did not answer"). A failure is
 *                 never swallowed: a rejected fetcher, a fetcher that throws at once and a non-error
 *                 rejection all end as `failed`. An answer belongs to the call that asked: a late answer
 *                 of an earlier key or an earlier try is dropped, and a new key or try shows `loading`
 *                 again, never the old value, unless the caller gives `keepLast` (K351): then the last
 *                 answer stays as `ready` with `refreshing: true` until the next one comes. `set(value)` puts an
 *                 edited copy in place of the answer until the next load; `onMissing` turns a 404 into a ready
 *                 value; `words` are the game's own sentences (./useAction). The fetcher is read fresh each time, so an inline function is
 *                 fine. `retry` keeps its identity. What each kind looks like is ./LoadState's.
 *                 For a request by path with the whole `ApiError` (and no retry) see ./useApiGet.
 * Depends on:     react, ./useAction
 * Source:         new in the kit (K263); the shape of ./useApiGet (the answer tied to its call) and the
 *                 "Try again" of seasonal-cases apps/web (its boards) at origin/master.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '../apiClient.js';
import { type ActionWords, sentenceOf } from './useAction.js';

interface Hands<T> {
  readonly retry: () => void;
  // Puts the game's own value in place of the answer until the next load (an edited copy, K351).
  readonly set: (value: T) => void;
}

export type Load<T> =
  | ({ readonly kind: 'loading' } & Hands<T>)
  | ({ readonly kind: 'failed'; readonly error: string } & Hands<T>)
  // `refreshing`: this is the last answer, shown while the next one is asked for (`keepLast`, K351).
  | ({ readonly kind: 'ready'; readonly value: T; readonly refreshing: boolean } & Hands<T>);

export interface LoadOptions<T> {
  // While a new key or a retry is asked for, keep showing the last answer as `ready` with `refreshing: true`
  // instead of going back to `loading`. The first load is still `loading`.
  readonly keepLast?: boolean;
  // A 404 is an answer, not a failure: `ready` with this value (a board nobody has opened yet).
  readonly onMissing?: () => T;
  // The game's own sentences for a failure (see ./useAction).
  readonly words?: ActionWords;
}

type Settled<T> =
  | { readonly kind: 'failed'; readonly error: string }
  | { readonly kind: 'ready'; readonly value: T };

// A rejection is a failure with a sentence, or, for a 404 where the caller named a value for it, an answer.
function rejectedAs<T>(error: unknown, { onMissing, words }: LoadOptions<T>): Settled<T> {
  return onMissing !== undefined && error instanceof ApiError && error.status === 404
    ? { kind: 'ready', value: onMissing() }
    : { kind: 'failed', error: sentenceOf(error, words) };
}

export function useLoad<T>(
  fetcher: () => Promise<T>,
  key = '',
  options: LoadOptions<T> = {},
): Load<T> {
  const [turn, setTurn] = useState(0);
  const [answered, setAnswered] = useState<{
    readonly id: string;
    readonly state: Settled<T>;
  } | null>(null);
  const [edited, setEdited] = useState<{ readonly id: string; readonly value: T } | null>(null);
  const latest = useRef(fetcher);
  const opts = useRef(options);
  const last = useRef<{ readonly value: T } | null>(null);
  useEffect(() => {
    latest.current = fetcher;
    opts.current = options;
  });
  const id = `${key}|${String(turn)}`;
  useEffect(() => {
    let current = true;
    const settle = (state: Settled<T>): void => {
      if (!current) return;
      if (state.kind === 'ready') last.current = { value: state.value };
      setAnswered({ id, state });
    };
    // `new Promise` runs the fetcher at once and turns a throw into a rejection.
    new Promise<T>((resolve) => {
      resolve(latest.current());
    }).then(
      (value) => {
        settle({ kind: 'ready', value });
      },
      (error: unknown) => {
        settle(rejectedAs(error, opts.current));
      },
    );
    return () => {
      current = false;
    };
  }, [id]);
  const retry = useCallback((): void => {
    setTurn((was) => was + 1);
  }, []);
  const set = useCallback(
    (value: T): void => {
      // The edited copy is also what `keepLast` shows while the next answer is asked for.
      last.current = { value };
      setEdited({ id, value });
    },
    [id],
  );
  const now = answered?.id === id ? answered.state : null;
  const held = edited?.id === id ? edited : null;
  return shown(
    { now, held, last: options.keepLast === true ? last.current : null },
    { retry, set },
  );
}

// What the caller sees: the settled answer of this call (an edited copy in place of a ready one, held until the next
// call asks again), else the last answer if `keepLast` gave one, else loading.
function shown<T>(
  seen: {
    readonly now: Settled<T> | null;
    readonly held: { readonly value: T } | null;
    readonly last: { readonly value: T } | null;
  },
  hands: Hands<T>,
): Load<T> {
  const { now, held, last } = seen;
  if (now === null) {
    return last === null
      ? { kind: 'loading', ...hands }
      : { kind: 'ready', value: last.value, refreshing: true, ...hands };
  }
  if (now.kind === 'failed') return { ...now, ...hands };
  return {
    kind: 'ready',
    value: held === null ? now.value : held.value,
    refreshing: false,
    ...hands,
  };
}
