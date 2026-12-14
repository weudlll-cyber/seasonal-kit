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

import { chatBarText, type ChatArrival } from '../chatArrivals.js';

// Characters of a name that are never cut (owner rule of 2026-12-14).
const NAME_KEPT = 10;

export function ChatBarLine(p: { readonly newest: ChatArrival | null }): ReactElement {
  const words = chatBarText(p.newest);
  const author = words === null ? null : (p.newest?.author ?? null);
  // By character, so a pair that makes one sign is not split.
  const head = author === null ? '' : Array.from(author).slice(0, NAME_KEPT).join('');
  return (
    <span className="sk-chat-bar-newest" title={author ?? undefined}>
      <strong>Chat</strong>
      {words === null ? null : author === null ? (
        <span className="sk-chat-bar-last"> · {words}</span>
      ) : (
        <>
          <span className="sk-chat-bar-mark"> · </span>
          <span className="sk-chat-bar-name">{head}</span>
          <span className="sk-chat-bar-last">{words.slice(head.length)}</span>
        </>
      )}
    </span>
  );
}

// The bar's whole name where the line is in parts: parts laid out side by side are read with spaces
// between them, which would break the name apart.
export function chatBarLabel(newest: ChatArrival | null, unread: number): string | undefined {
  const words = chatBarText(newest);
  if (words === null || newest?.author == null) return undefined;
  return `Chat · ${words}${unread === 0 ? '' : ` ${String(unread)} unread`}`;
}
