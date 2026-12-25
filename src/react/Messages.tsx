/**
 * @file   src/react/Messages.tsx
 * @brief  The kit's small messages: the line after an action (K262; the field line and the banner
 *         follow in the same file).
 *
 * Responsibility: `ActionMessage` is one line (wrapping) after an action: an error is announced at
 *                 once (`role="alert"`), a done or info line when the reader is free
 *                 (`role="status"`). One look for all (../../css/blocks.css), from kit tokens, text
 *                 never under 14 px. The words are the project's.
 * Depends on:     react
 * Source:         seasonal-entertainment client/src/components/FormField.jsx (`FormMessage`) and
 *                 client/src/chat/ChatNotice.jsx at origin/master: the same alert/status pair,
 *                 written twice there.
 */
import type { ReactElement, ReactNode } from 'react';

export type ActionTone = 'error' | 'done' | 'info';

export interface ActionMessageProps {
  readonly tone: ActionTone;
  readonly children: ReactNode;
  readonly id?: string;
}

export function ActionMessage(p: ActionMessageProps): ReactElement {
  return (
    <p
      id={p.id}
      className={`sk-message sk-message--${p.tone}`}
      role={p.tone === 'error' ? 'alert' : 'status'}
    >
      {p.children}
    </p>
  );
}
