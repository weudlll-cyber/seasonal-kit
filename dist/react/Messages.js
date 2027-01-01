import { jsx as _jsx } from "react/jsx-runtime";
export function ActionMessage(p) {
    return (_jsx("p", { id: p.id, "data-testid": p['data-testid'], title: p.title, className: ['sk-message', `sk-message--${p.tone}`, p.className].filter(Boolean).join(' '), role: p.tone === 'error' ? 'alert' : 'status', "data-sk-block": "action-message", children: p.children }));
}
export function FieldMessage(p) {
    return (_jsx("p", { id: p.id, "data-testid": p['data-testid'], title: p.title, className: ['sk-message', 'sk-message--error', p.className].filter(Boolean).join(' '), role: p.announce === false ? undefined : 'alert', "data-sk-block": "field-message", children: p.children }));
}
