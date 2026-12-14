import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { chatBarText } from '../chatArrivals.js';
// Characters of a name that are never cut (owner rule of 2026-12-14).
const NAME_KEPT = 10;
export function ChatBarLine(p) {
    const words = chatBarText(p.newest);
    const author = words === null ? null : (p.newest?.author ?? null);
    // By character, so a pair that makes one sign is not split.
    const head = author === null ? '' : Array.from(author).slice(0, NAME_KEPT).join('');
    return (_jsxs("span", { className: "sk-chat-bar-newest", title: author ?? undefined, children: [_jsx("strong", { children: "Chat" }), words === null ? null : author === null ? (_jsxs("span", { className: "sk-chat-bar-last", children: [" \u00B7 ", words] })) : (_jsxs(_Fragment, { children: [_jsx("span", { className: "sk-chat-bar-mark", children: " \u00B7 " }), _jsx("span", { className: "sk-chat-bar-name", children: head }), _jsx("span", { className: "sk-chat-bar-last", children: words.slice(head.length) })] }))] }));
}
// The bar's whole name where the line is in parts: parts laid out side by side are read with spaces
// between them, which would break the name apart.
export function chatBarLabel(newest, unread) {
    const words = chatBarText(newest);
    if (words === null || newest?.author == null)
        return undefined;
    return `Chat · ${words}${unread === 0 ? '' : ` ${String(unread)} unread`}`;
}
