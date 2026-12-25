/**
 * @file   src/react/useAction.ts
 * @brief  React hook: runs one async action and keeps its refusal as one plain sentence (K262).
 *
 * Responsibility: `useAction()` gives `{ busy, error, run }`. `run(action)` ignores a second call
 *                 while one is running (a double click does nothing), clears the last error, runs the
 *                 action and settles to `true` when it worked. It settles to `false` for a refused
 *                 ack (`{ ok: false, error }`), a thrown `ApiError` (the server's sentence, else its
 *                 reason, else "the server answered <status>"; status 0 is "the server did not
 *                 answer") or any other failure ("something went wrong": a raw message of a library
 *                 is never shown). It never throws, so `void run(...)` is safe as a click handler.
 *                 `sentenceOf` is the same sentence for any caught error, for a game's own code.
 * Depends on:     react, ../apiClient
 * Source:         seasonal-cases apps/web/src/lib/useAction.ts (the model: busy and error, a refused
 *                 `Ack` counts as an error); the ApiError shape is the kit's (../apiClient).
 */
import { useCallback, useRef, useState } from 'react';
import { ApiError } from '../apiClient.js';
const NO_ANSWER = 'the server did not answer';
const textIn = (body, key) => {
    const value = body?.[key];
    return typeof value === 'string' && value !== '' ? value : null;
};
/** What to show for a failed call: the server's sentence where it answered with one. */
export function sentenceOf(error) {
    if (!(error instanceof ApiError))
        return 'something went wrong';
    if (error.status === 0)
        return NO_ANSWER;
    return (textIn(error.body, 'error') ?? error.reason ?? `the server answered ${String(error.status)}`);
}
// A refused ack is an answer that says `ok: false`; its sentence, or a plain one without it.
const refusalOf = (result) => typeof result === 'object' && result !== null && result.ok === false
    ? (textIn(result, 'error') ?? 'the server refused it')
    : null;
export function useAction() {
    const [state, setState] = useState({
        busy: false,
        error: null,
    });
    // A ref, not the state: two clicks in one frame both see the render before the first run.
    const running = useRef(false);
    const run = useCallback(async (action) => {
        if (running.current)
            return false;
        running.current = true;
        setState({ busy: true, error: null });
        let error;
        try {
            error = refusalOf(await action());
        }
        catch (caught) {
            error = sentenceOf(caught);
        }
        running.current = false;
        setState({ busy: false, error });
        return error === null;
    }, []);
    return { busy: state.busy, error: state.error, run };
}
