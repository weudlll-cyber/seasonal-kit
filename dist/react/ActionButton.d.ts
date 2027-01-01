/**
 * @file   src/react/ActionButton.tsx
 * @brief  A button that runs an async action: busy while it runs, its refusal under it (K263).
 *
 * Responsibility: runs `action` through ./useAction. While it runs the button is disabled and
 *                 `aria-busy`, so a second click does nothing; its label stays (a `busyLabel` is the
 *                 caller's choice). A failure shows as one sentence under the button, an
 *                 `ActionMessage` of tone error, tied to it by `aria-describedby`. `tone` picks the
 *                 kit's button look (`sk-btn`, primary, danger). At least 44 px high, as wide as its
 *                 label. `submit` makes it a form's submit button (K338): busy state and error line as above, the
 *                 form's own checks first, Enter in a field submits; no `onSubmit` of the project is needed.
 * Depends on:     react, ./useAction, ./Messages
 * Source:         seasonal-entertainment client/src/components/BusyButton.jsx (the disabled, busy
 *                 button) and seasonal-cases apps/web/src/lib/useAction.ts (busy and error) at
 *                 origin/master.
 */
import { type ReactElement, type ReactNode } from 'react';
import { type ActionWords } from './useAction.js';
export type ButtonTone = 'plain' | 'primary' | 'danger';
export interface ActionButtonProps {
    readonly action: () => Promise<unknown>;
    readonly children: ReactNode;
    readonly tone?: ButtonTone;
    readonly busyLabel?: ReactNode;
    readonly disabled?: boolean;
    readonly submit?: boolean;
    readonly onDone?: () => void;
    readonly words?: ActionWords;
    readonly 'data-testid'?: string;
    readonly className?: string;
    readonly title?: string;
}
export declare const buttonClass: (tone: ButtonTone) => string;
export declare function ActionButton(p: ActionButtonProps): ReactElement;
