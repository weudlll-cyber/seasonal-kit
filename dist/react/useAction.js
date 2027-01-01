/**
 * @file   src/react/useAction.ts
 * @brief  React hook: runs one async action and keeps its refusal as one plain sentence (K263).
 *
 * Responsibility: `useAction()` gives `{ busy, error, run }`. `run(action)` ignores a second call
 *                 while one is running (a double click does nothing), clears the last error, runs the
 *                 action and settles to `true` when it worked. It settles to `false` for a refused
 *                 ack (`{ ok: false, error }`), a thrown `ApiError` (the server's sentence, else its
 *                 reason, else "the server answered <status>"; status 0 is "the server did not
 *                 answer") or any other failure ("something went wrong": a raw message of a library
 *                 is never shown). It never throws, so `void run(...)` is safe as a click handler.
 *                 `sentenceOf` is the same sentence for any caught error, for a game's own code.
 *                 Both take `words` (K347): a game's own sentence for "something went wrong", "the server
 *                 did not answer", "the server refused it" and the status line; the server's own
 *                 sentence still comes first.
 * Depends on:     react, ../apiClient
 * Source:         seasonal-cases apps/web/src/lib/useAction.ts (the model: busy and error, a refused
 *                 `Ack` counts as an error); the ApiError shape is the kit's (../apiClient).
 */
import { useCallback, useRef, useState } from 'react';
import { ApiError } from '../apiClient.js';
const textIn = (body, key) => {
    const value = body?.[key];
    return typeof value === 'string' && value !== '' ? value : null;
};
/**
 * What to show for a failed call: the server's sentence where it answered with one, else the
 * game's own `words` or the kit's plain ones.
 */
export function sentenceOf(error, words = {}) {
    if (!(error instanceof ApiError))
        return words.failed ?? 'something went wrong';
    if (error.status === 0)
        return words.noAnswer ?? 'the server did not answer';
    return (textIn(error.body, 'error') ??
        error.reason ??
        words.answered?.(error.status) ??
        `the server answered ${String(error.status)}`);
}
// A refused ack is an answer that says `ok: false`; its sentence, or a plain one without it.
const refusalOf = (result, words) => typeof result === 'object' && result !== null && result.ok === false
    ? (textIn(result, 'error') ?? words.refused ?? 'the server refused it')
    : null;
export function useAction(words = {}) {
    const [state, setState] = useState({
        busy: false,
        error: null,
    });
    // A ref, not the state: two clicks in one frame both see the render before the first run.
    const running = useRef(false);
    // The words of the latest render, so `run` keeps one identity whatever the caller passes.
    const wordsRef = useRef(words);
    wordsRef.current = words;
    const run = useCallback(async (action) => {
        if (running.current)
            return false;
        running.current = true;
        setState({ busy: true, error: null });
        let error;
        try {
            error = refusalOf(await action(), wordsRef.current);
        }
        catch (caught) {
            error = sentenceOf(caught, wordsRef.current);
        }
        running.current = false;
        setState({ busy: false, error });
        return error === null;
    }, []);
    return { busy: state.busy, error: state.error, run };
}
