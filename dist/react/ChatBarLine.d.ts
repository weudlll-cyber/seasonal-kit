/**
 * @file   src/react/ChatBarLine.tsx
 * @brief  The closed phone chat bar's line: "Chat · <author>: <newest message>" (./ChatDock).
 *
 * Responsibility: the name rule (since v0.63.1, K177): the author's first 10 characters are always
 *                 seen, a name of 10 or fewer whole. They are a part of their own, which takes the
 *                 next line where the first has no room for it (../../css/dock.css); only what
 *                 follows ends in an ellipsis. The full name is the line's tooltip. A system line
 *                 (no author) is one part, as before. The words are those of `chatBarText`.
 * Depends on:     ../chatArrivals
 * Source:         ./ChatDock.tsx, its bar's line moved here (v0.63.1).
 */
import type { ReactElement } from 'react';
import { type ChatArrival } from '../chatArrivals.js';
export declare function ChatBarLine(p: {
    readonly newest: ChatArrival | null;
}): ReactElement;
export declare function chatBarLabel(newest: ChatArrival | null, unread: number): string | undefined;
