import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
const marks = (p, base) => ({
    className: [base, p.className].filter(Boolean).join(' '),
    'data-testid': p['data-testid'],
    title: p.title,
});
export function LoadState(p) {
    if (p.status === 'loading') {
        const loading = p.children ?? 'Loading…';
        return (_jsx("div", { ...marks(p, 'sk-load-state'), role: "status", "aria-busy": "true", "data-sk-block": "load-state", "data-sk-state": "loading", children: p.skeleton === true ? (_jsxs(_Fragment, { children: [_jsx("span", { className: "sk-load-skeleton", "aria-hidden": "true" }), _jsx("span", { className: "sk-visually-hidden", children: loading })] })) : (loading) }));
    }
    if (p.status === 'failed') {
        return (_jsxs("div", { ...marks(p, 'sk-load-state sk-load-state--failed'), role: "alert", "data-sk-block": "load-state", "data-sk-state": "failed", children: [_jsx("span", { className: "sk-load-text", children: p.children }), _jsx("button", { type: "button", className: "sk-btn", onClick: p.onRetry, children: p.retryLabel ?? 'Try again' })] }));
    }
    return (_jsx("p", { ...marks(p, 'sk-load-state'), "data-sk-block": "load-state", "data-sk-state": p.status, children: p.children }));
}
