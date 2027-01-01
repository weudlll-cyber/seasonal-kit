import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/Confirm.tsx
 * @brief  The confirmation in the page, not in a browser dialog: `ConfirmButton` and `useConfirm` (K263).
 *
 * Responsibility: `ConfirmButton` is a button with its label; pressed, the same place shows the question,
 *                 a confirm button (the danger look where the caller says so) and "Keep" (`keepLabel` gives the
 *                 button another word: "Cancel", "Keep playing"; K333). Confirm runs the
 *                 action through ./useAction (busy and the refusal as one sentence, like ./ActionButton);
 *                 a refusal leaves the question open under its message. Escape and "Keep" go back and
 *                 send nothing. Focus moves to the confirm button when the question opens and back to the
 *                 button when it closes. `typed` adds a field: the confirm button stays locked until
 *                 exactly that text is typed (deleting an account by its own name); then the focus goes
 *                 to the field, as a locked button cannot take it. `useConfirm` is the same question
 *                 for a change that is no button (a select, a checkbox, a role change): `ask(request)`
 *                 shows `element` where the caller puts it; the control stays at its old value (the
 *                 caller applies the new one in `action`, and only there) and the focus goes back to what
 *                 held it. On a phone (the kit's phone view) the buttons stand under the question.
 *                 Minimum space: the question line and two 44 px buttons.
 *                 `input` adds a field the action needs (a reason, a password, a code: the confirm button stays locked
 *                 until it is long enough, `action` receives the text) and `after` asks a second question in the same
 *                 place once the first action worked (K341). The fields, the buttons and their state are ./ConfirmParts.
 * Depends on:     react, ./ActionButton (the tone's class), ./ConfirmParts, ./useAction, ./dockSight
 * Source:         seasonal-entertainment client/src/components/ConfirmDelete.jsx, seasonal-bingo-royale
 *                 apps/web/src/admin/AdminTestRounds.tsx (`Confirmed`) and seasonal-mini-games
 *                 apps/admin/src/ConfirmDialog.tsx (the typed "ask", `useConfirm`) at origin/master: the
 *                 same question built three times, the last as a window over the page.
 */
import { useCallback, useEffect, useId, useRef, useState, } from 'react';
import { buttonClass } from './ActionButton.js';
import { ConfirmButtons, InputField, TypedField, useConfirmFields, } from './ConfirmParts.js';
import { useViewMarks } from './dockSight.js';
import { useAction } from './useAction.js';
// The attributes of the game's own marks, for the button and for the form.
const marksOf = (p, base) => ({
    className: [base, p.className].filter(Boolean).join(' '),
    'data-testid': p['data-testid'],
    title: p.title,
});
function Confirmation(p) {
    useViewMarks();
    const { busy, error, run } = useAction();
    const f = useConfirmFields(p.typed, p.input);
    const questionId = useId();
    const submit = (e) => {
        e.preventDefault();
        if (!f.unlocked)
            return;
        void run(() => p.action(f.value)).then((worked) => {
            if (worked)
                p.onClose(true);
        });
    };
    const escape = (e) => {
        if (e.key !== 'Escape' || busy)
            return;
        // Only this question closes, not a layer around it that closes on Escape too.
        e.stopPropagation();
        p.onClose(false);
    };
    return (_jsxs("form", { ...marksOf(p, p.inline === true ? 'sk-confirm sk-confirm--inline' : 'sk-confirm'), role: "group", "aria-labelledby": questionId, "data-sk-block": "confirm", onSubmit: submit, onKeyDown: escape, children: [_jsx("p", { id: questionId, className: "sk-confirm-question", title: p.inline === true && typeof p.question === 'string' ? p.question : undefined, children: p.question }), p.typed === undefined ? null : (_jsx(TypedField, { typed: p.typed, text: f.text, onText: f.setText, field: f.typedField })), p.input === undefined ? null : (_jsx(InputField, { input: p.input, text: f.given, onText: f.setGiven, field: f.inputField })), _jsx(ConfirmButtons, { label: p.confirmLabel, keepLabel: p.keepLabel ?? 'Keep', danger: p.danger === true, locked: !f.unlocked, busy: busy, error: error, confirm: f.confirm, onKeep: () => {
                    p.onClose(false);
                } })] }));
}
// The question and, where its request has an `after`, the second one in the same place once the first worked (K341).
// Each step is its own `Confirmation` (nothing typed carries over); only the last step's success closes the whole.
function Question(p) {
    const [step, setStep] = useState({
        request: p,
        turn: 0,
    });
    const { after } = step.request;
    return (_jsx(Confirmation, { ...step.request, "data-testid": p['data-testid'], className: p.className, title: p.title, inline: p.inline, onClose: (done) => {
            if (done && after !== undefined)
                setStep({ request: after, turn: step.turn + 1 });
            else
                p.onClose(done);
        } }, step.turn));
}
export function ConfirmButton(p) {
    const [asking, setAsking] = useState(false);
    const trigger = useRef(null);
    // The button is gone while the question stands, so the focus returns after it is back.
    const returning = useRef(false);
    useEffect(() => {
        if (asking || !returning.current)
            return;
        returning.current = false;
        trigger.current?.focus();
    }, [asking]);
    if (!asking) {
        return (_jsx("button", { ref: trigger, type: "button", ...marksOf(p, buttonClass(p.danger === true ? 'danger' : 'plain')), "data-sk-block": "confirm", onClick: () => {
                setAsking(true);
            }, children: p.label }));
    }
    return (_jsx(Question, { ...p, onClose: (done) => {
            returning.current = true;
            setAsking(false);
            if (done)
                p.onDone?.();
        } }));
}
export function useConfirm() {
    const [asked, setAsked] = useState(null);
    const from = useRef(null);
    const ask = useCallback((request) => {
        from.current = document.activeElement;
        setAsked((was) => ({ request, turn: (was?.turn ?? 0) + 1 }));
    }, []);
    const element = asked === null ? null : (_jsx(Question
    // A new question starts afresh: nothing typed for the one before.
    , { ...asked.request, onClose: () => {
            setAsked(null);
            from.current?.focus();
        } }, asked.turn));
    return { element, ask };
}
