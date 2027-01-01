import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { useId } from 'react';
import { ActionMessage } from './Messages.js';
import { useAction } from './useAction.js';
// The kit's button classes for a tone.
export const buttonClass = (tone) => tone === 'plain' ? 'sk-btn' : `sk-btn sk-btn--${tone}`;
export function ActionButton(p) {
    const { busy, error, run } = useAction(p.words);
    const messageId = useId();
    const click = (e) => {
        if (p.submit === true) {
            // The form's own submit is the action: no reload, and its fields are checked first (Enter in a field clicks
            // the form's submit button, so this is the one path for both).
            e.preventDefault();
            if (e.currentTarget.form?.reportValidity() === false)
                return;
        }
        void run(p.action).then((worked) => {
            if (worked)
                p.onDone?.();
        });
    };
    return (_jsxs("div", { className: "sk-action", "data-sk-block": "action-button", children: [_jsx("button", { type: p.submit === true ? 'submit' : 'button', className: [buttonClass(p.tone ?? 'plain'), p.className].filter(Boolean).join(' '), "data-testid": p['data-testid'], title: p.title, disabled: busy || p.disabled === true, "aria-busy": busy, "aria-describedby": error === null ? undefined : messageId, onClick: click, children: busy && p.busyLabel !== undefined ? p.busyLabel : p.children }), error === null ? null : (_jsx(ActionMessage, { tone: "error", id: messageId, children: error }))] }));
}
