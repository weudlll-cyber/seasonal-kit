/**
 * @file   src/react/Messages.tsx
 * @brief  The kit's small messages: the line after an action and the line under one field (K263; the
 *         page-wide banner is ./Banner).
 *
 * Responsibility: `ActionMessage` is one line (wrapping) after an action: an error is announced at
 *                 once (`role="alert"`), a done or info line when the reader is free
 *                 (`role="status"`). `FieldMessage` is the error under one input: the input names it
 *                 in `aria-describedby` (its `id` is the caller's), and it is announced when it
 *                 appears, unless the caller gives `announce={false}` (K349). One look for all (../../css/blocks.css, `sk-message`), from kit tokens,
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
    readonly 'data-testid'?: string;
    readonly className?: string;
    readonly title?: string;
}
export declare function ActionMessage(p: ActionMessageProps): ReactElement;
export interface FieldMessageProps {
    readonly id: string;
    readonly children: ReactNode;
    readonly announce?: boolean;
    readonly 'data-testid'?: string;
    readonly className?: string;
    readonly title?: string;
}
export declare function FieldMessage(p: FieldMessageProps): ReactElement;
