import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useViewMarks } from './dockSight.js';
export function BackLink(p) {
    useViewMarks();
    if (!p.websiteMode)
        return null;
    return (_jsxs("a", { className: p.inBar === true ? 'sk-back-link sk-back-link-bar' : 'sk-back-link', href: "/games", "data-testid": "back-link", children: [_jsx("span", { "aria-hidden": "true", children: "\u2190" }), ' ', _jsx("span", { className: "sk-back-words", children: "Seasonal Entertainment" })] }));
}
