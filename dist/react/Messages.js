import { jsx as _jsx } from "react/jsx-runtime";
export function ActionMessage(p) {
    return (_jsx("p", { id: p.id, className: `sk-message sk-message--${p.tone}`, role: p.tone === 'error' ? 'alert' : 'status', "data-sk-block": "action-message", children: p.children }));
}
export function FieldMessage(p) {
    return (_jsx("p", { id: p.id, className: "sk-message sk-message--error", role: p.announce === false ? undefined : 'alert', "data-sk-block": "field-message", children: p.children }));
}
