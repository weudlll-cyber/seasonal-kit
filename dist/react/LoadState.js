import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
export function LoadState(p) {
    if (p.status === 'loading') {
        return (_jsx("div", { className: "sk-load-state", role: "status", "aria-busy": "true", "data-sk-block": "load-state", "data-sk-state": "loading", children: p.skeleton === true ? (_jsxs(_Fragment, { children: [_jsx("span", { className: "sk-load-skeleton", "aria-hidden": "true" }), _jsx("span", { className: "sk-visually-hidden", children: "Loading\u2026" })] })) : ('Loading…') }));
    }
    if (p.status === 'failed') {
        return (_jsxs("div", { className: "sk-load-state sk-load-state--failed", role: "alert", "data-sk-block": "load-state", "data-sk-state": "failed", children: [_jsx("span", { className: "sk-load-text", children: p.children }), _jsx("button", { type: "button", className: "sk-btn", onClick: p.onRetry, children: "Try again" })] }));
    }
    return (_jsx("p", { className: "sk-load-state", "data-sk-block": "load-state", "data-sk-state": p.status, children: p.children }));
}
