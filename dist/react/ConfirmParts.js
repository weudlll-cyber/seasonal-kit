import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
/**
 * @file   src/react/ConfirmParts.tsx
 * @brief  The parts of one confirmation question: its two fields, its buttons and the state of its fields (K263, K341).
 *
 * Responsibility: `TypedField` (the text to type before the confirm button unlocks), `InputField` (the field the
 *                 action needs: a reason, a password, a code), `ConfirmButtons` (the confirm button, the going-back
 *                 button and the refusal under them) and `useConfirmFields`, which holds what was typed and says
 *                 whether the confirm button is unlocked and what the action receives. The question itself, its
 *                 focus and its steps are ./Confirm.
 * Depends on:     react, ./ActionButton (the tone's class), ./Messages
 * Used by:        ./Confirm
 * Source:         split from ./Confirm (K341) when the field and the second step made it longer than a file should be.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { buttonClass } from './ActionButton.js';
import { ActionMessage } from './Messages.js';
// The typed text of a confirmation that is locked until it is typed.
export function TypedField(p) {
    return (_jsxs("label", { className: "sk-field", children: [_jsxs("span", { children: ["Type \u201C", p.typed, "\u201D to confirm"] }), _jsx("input", { ref: p.field, className: "sk-input", value: p.text, autoComplete: "off", onChange: (e) => {
                    p.onText(e.target.value);
                } })] }));
}
// The field of `input`: a labelled input, text or password.
export function InputField(p) {
    return (_jsxs("label", { className: "sk-field", children: [_jsx("span", { children: p.input.label }), _jsx("input", { ref: p.field, className: "sk-input", type: p.input.type ?? 'text', value: p.text, maxLength: p.input.maxLength, autoComplete: p.input.type === 'password' ? 'current-password' : 'off', onChange: (e) => {
                    p.onText(e.target.value);
                } })] }));
}
// The confirm button and the going-back button, and under them the refusal of an action that failed.
export function ConfirmButtons(p) {
    const messageId = useId();
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "sk-confirm-buttons", children: [_jsx("button", { ref: p.confirm, type: "submit", className: buttonClass(p.danger ? 'danger' : 'primary'), disabled: p.busy || p.locked, "aria-busy": p.busy, "aria-describedby": p.error === null ? undefined : messageId, children: p.label }), _jsx("button", { type: "button", className: "sk-btn", disabled: p.busy, onClick: p.onKeep, children: p.keepLabel })] }), p.error === null ? null : (_jsx(ActionMessage, { tone: "error", id: messageId, children: p.error }))] }));
}
// What was typed in a question's two fields, whether the confirm button is unlocked, and the focus: the field first
// where there is one (a locked button takes no focus), else the confirm button.
export function useConfirmFields(typed, input) {
    const [text, setText] = useState('');
    const [given, setGiven] = useState('');
    const confirm = useRef(null);
    const typedField = useRef(null);
    const inputField = useRef(null);
    useEffect(() => {
        (typedField.current ?? inputField.current ?? confirm.current)?.focus();
    }, []);
    const value = input?.type === 'password' ? given : given.trim();
    const unlocked = (typed === undefined || text === typed) &&
        (input === undefined || value.length >= (input.minLength ?? 1));
    return { text, setText, given, setGiven, value, unlocked, confirm, typedField, inputField };
}
