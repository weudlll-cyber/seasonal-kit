/**
 * @file   src/react/useLoad.ts
 * @brief  React hook: loads one thing and keeps a failure as a sentence to show and a way to try again (K262).
 *
 * Responsibility: `useLoad(fetcher, key?)` calls `fetcher` once on mount, again whenever `key` changes and
 *                 again on `retry()`. It gives `{ kind: 'loading' }` until the answer, then
 *                 `{ kind: 'ready', value }` or `{ kind: 'failed', error }`, `error` being the plain
 *                 sentence of ./useAction's `sentenceOf` (status 0: "the server did not answer"). A failure is
 *                 never swallowed: a rejected fetcher, a fetcher that throws at once and a non-error
 *                 rejection all end as `failed`. An answer belongs to the call that asked: a late answer
 *                 of an earlier key or an earlier try is dropped, and a new key or try shows `loading`
 *                 again, never the old value. The fetcher is read fresh each time, so an inline function is
 *                 fine. `retry` keeps its identity. What each kind looks like is ./LoadState's.
 *                 For a request by path with the whole `ApiError` (and no retry) see ./useApiGet.
 * Depends on:     react, ./useAction
 * Source:         new in the kit (K262); the shape of ./useApiGet (the answer tied to its call) and the
 *                 "Try again" of seasonal-cases apps/web (its boards) at origin/master.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { sentenceOf } from './useAction.js';
export function useLoad(fetcher, key = '') {
    const [turn, setTurn] = useState(0);
    const [answered, setAnswered] = useState(null);
    const latest = useRef(fetcher);
    useEffect(() => {
        latest.current = fetcher;
    });
    const id = `${key}|${String(turn)}`;
    useEffect(() => {
        let current = true;
        const settle = (state) => {
            if (current)
                setAnswered({ id, state });
        };
        // `new Promise` runs the fetcher at once and turns a throw into a rejection.
        new Promise((resolve) => {
            resolve(latest.current());
        }).then((value) => {
            settle({ kind: 'ready', value });
        }, (error) => {
            settle({ kind: 'failed', error: sentenceOf(error) });
        });
        return () => {
            current = false;
        };
    }, [id]);
    const retry = useCallback(() => {
        setTurn((was) => was + 1);
    }, []);
    return answered?.id === id ? { ...answered.state, retry } : { kind: 'loading', retry };
}
