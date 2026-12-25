/**
 * @file   src/react/ActionButton.tsx
 * @brief  A button that runs an async action: busy while it runs, its refusal under it (K262).
 *
 * Responsibility: runs `action` through ./useAction. While it runs the button is disabled and
 *                 `aria-busy`, so a second click does nothing; its label stays (a `busyLabel` is the
 *                 caller's choice). A failure shows as one sentence under the button, an
 *                 `ActionMessage` of tone error, tied to it by `aria-describedby`. `tone` picks the
 *                 kit's button look (`sk-btn`, primary, danger). At least 44 px high, as wide as its
 *                 label. For a form's submit, a project calls `useAction().run` in `onSubmit`.
 * Depends on:     react, ./useAction, ./Messages
 * Source:         seasonal-entertainment client/src/components/BusyButton.jsx (the disabled, busy
 *                 button) and seasonal-cases apps/web/src/lib/useAction.ts (busy and error) at
 *                 origin/master.
 */
import { useId, type ReactElement, type ReactNode } from 'react';

import { ActionMessage } from './Messages.js';
import { useAction } from './useAction.js';

export type ButtonTone = 'plain' | 'primary' | 'danger';

export interface ActionButtonProps {
  readonly action: () => Promise<unknown>;
  readonly children: ReactNode;
  readonly tone?: ButtonTone;
  // Shown instead of the label while the action runs; left out, the label stays.
  readonly busyLabel?: ReactNode;
  readonly disabled?: boolean;
  // Runs once the action worked.
  readonly onDone?: () => void;
}

// The kit's button classes for a tone.
export const buttonClass = (tone: ButtonTone): string =>
  tone === 'plain' ? 'sk-btn' : `sk-btn sk-btn--${tone}`;

export function ActionButton(p: ActionButtonProps): ReactElement {
  const { busy, error, run } = useAction();
  const messageId = useId();
  const click = (): void => {
    void run(p.action).then((worked) => {
      if (worked) p.onDone?.();
    });
  };
  return (
    <div className="sk-action" data-sk-block="action-button">
      <button
        type="button"
        className={buttonClass(p.tone ?? 'plain')}
        disabled={busy || p.disabled === true}
        aria-busy={busy}
        aria-describedby={error === null ? undefined : messageId}
        onClick={click}
      >
        {busy && p.busyLabel !== undefined ? p.busyLabel : p.children}
      </button>
      {error === null ? null : (
        <ActionMessage tone="error" id={messageId}>
          {error}
        </ActionMessage>
      )}
    </div>
  );
}
