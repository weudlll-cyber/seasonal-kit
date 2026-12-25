/**
 * @file   src/react/Messages.tsx
 * @brief  The kit's small messages: the line after an action and the line under one field (K262; the
 *         page-wide banner is ./Banner).
 *
 * Responsibility: `ActionMessage` is one line (wrapping) after an action: an error is announced at
 *                 once (`role="alert"`), a done or info line when the reader is free
 *                 (`role="status"`). `FieldMessage` is the error under one input: the input names it
 *                 in `aria-describedby` (its `id` is the caller's), and it is announced when it
 *                 appears. One look for all (../../css/blocks.css, `sk-message`), from kit tokens,
 *                 text never under 14 px. The words are the project's.
 * Depends on:     react
 * Source:         seasonal-entertainment client/src/components/FormField.jsx (`FormMessage`) and
 *                 client/src/chat/ChatNotice.jsx at origin/master: the same alert/status pair,
 *                 written twice there; seasonal-mini-games apps/web/src/components/fields.tsx
 *                 (`sk-field-help--error`, the field's line) at origin/master.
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
      data-sk-block="action-message"
    >
      {p.children}
    </p>
  );
}

export interface FieldMessageProps {
  // The id the input names in its `aria-describedby`.
  readonly id: string;
  readonly children: ReactNode;
}

export function FieldMessage(p: FieldMessageProps): ReactElement {
  return (
    <p
      id={p.id}
      className="sk-message sk-message--error"
      role="alert"
      data-sk-block="field-message"
    >
      {p.children}
    </p>
  );
}
