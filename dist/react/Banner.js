import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ActionButton } from './ActionButton.js';
// What a screen reader hears before the sentence, where the colour is no sign for it.
const LEAD = {
    info: '',
    warning: 'Warning: ',
    error: 'Error: ',
};
// The live role of a banner that is news: an error at once, the others when the reader is free; none where static.
function roleOf(p) {
    if (p.announce === false)
        return undefined;
    return p.tone === 'error' ? 'alert' : 'status';
}
export function Banner(p) {
    const { action } = p;
    return (_jsxs("div", { className: ['sk-banner', `sk-banner--${p.tone}`, p.className].filter(Boolean).join(' '), role: roleOf(p), "data-testid": p['data-testid'], title: p.title, "data-sk-block": "banner", children: [_jsxs("p", { className: "sk-banner-text", children: [_jsx("span", { className: "sk-visually-hidden", children: LEAD[p.tone] }), p.children] }), action === undefined ? null : (_jsx(ActionButton, { tone: "primary", action: () => Promise.resolve(action.run()), children: action.label })), p.onClose === undefined ? null : (_jsx("button", { type: "button", className: "sk-btn sk-banner-close", "aria-label": "Close", onClick: p.onClose, children: _jsx("svg", { viewBox: "0 0 24 24", width: "20", height: "20", "aria-hidden": "true", focusable: "false", children: _jsx("path", { d: "M6 6l12 12M18 6L6 18", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round" }) }) }))] }));
}
