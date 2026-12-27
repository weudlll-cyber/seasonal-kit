import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { HEADINGS } from './headingTag.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
const LOOK_CLASS = { card: '', inset: ' sk-panel--inset', plain: ' sk-panel--bare' };
// The body of running text: scrolls by its own rule (css/panel.css), no `sk-scroll-box`, so no shadow.
function TextBody(p) {
    const stop = useScrollTabStop(undefined, p.name);
    return (_jsx("div", { className: "sk-panel-body", ref: stop, children: p.children }));
}
// The body that is a list: a `ScrollBox` with the Tab stop on the box's own ref.
function ListBody(p) {
    const stop = useScrollTabStop(undefined, p.name);
    return (_jsx(ScrollBox, { className: "sk-panel-body", leastRows: p.rows, boxRef: stop, children: p.children }));
}
export function Panel(p) {
    const Heading = HEADINGS[p.level];
    const look = p.look ?? 'card';
    // The section is no landmark of its own: the body is the named region while it scrolls, and a second one of
    // the same name would be a duplicate landmark (axe `landmark-unique`).
    return (_jsxs("section", { className: `sk-panel sk-panel-block${LOOK_CLASS[look]}`, "data-sk-block": "panel", "data-sk-look": look, "data-sk-tone": p.tone, children: [_jsxs("header", { className: "sk-panel-head", children: [_jsx(Heading, { className: p.titleHidden === true ? 'sk-panel-title sk-visually-hidden' : 'sk-panel-title', children: p.title }), p.aside === undefined ? null : _jsx("div", { className: "sk-panel-aside", children: p.aside })] }), p.leastRows === undefined ? (_jsx(TextBody, { name: p.title, children: p.children })) : (_jsx(ListBody, { name: p.title, rows: p.leastRows, children: p.children })), p.foot === undefined ? null : _jsx("footer", { className: "sk-panel-foot", children: p.foot })] }));
}
