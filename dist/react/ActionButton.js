import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { useId } from 'react';
import { ActionMessage } from './Messages.js';
import { useAction } from './useAction.js';
// The kit's button classes for a tone.
export const buttonClass = (tone) => tone === 'plain' ? 'sk-btn' : `sk-btn sk-btn--${tone}`;
export function ActionButton(p) {
    const { busy, error, run } = useAction();
    const messageId = useId();
    const click = () => {
        void run(p.action).then((worked) => {
            if (worked)
                p.onDone?.();
        });
    };
    return (_jsxs("div", { className: "sk-action", "data-sk-block": "action-button", children: [_jsx("button", { type: "button", className: buttonClass(p.tone ?? 'plain'), disabled: busy || p.disabled === true, "aria-busy": busy, "aria-describedby": error === null ? undefined : messageId, onClick: click, children: busy && p.busyLabel !== undefined ? p.busyLabel : p.children }), error === null ? null : (_jsx(ActionMessage, { tone: "error", id: messageId, children: error }))] }));
}
