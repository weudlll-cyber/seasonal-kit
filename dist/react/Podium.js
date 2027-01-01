import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { moreProps, withOwn } from './ownAttrs.js';
const PLACES = 3;
function Steps(p) {
    const placed = (p.placed ?? []).slice(0, PLACES);
    if (placed.length === 0)
        return null;
    return (_jsx("ol", { className: "sk-podium", "data-sk-form": p.form ?? 'steps', "aria-label": p.label, children: placed.map((one, i) => (_jsxs("li", { ...withOwn({
                className: 'sk-podium-step',
                'data-sk-place': one.place,
                'data-sk-slot': i + 1,
                'data-sk-tone': one.tone,
                ...(p.own === one.key ? { 'data-sk-viewer': '' } : {}),
            }, one.attrs), children: [_jsx("span", { className: "sk-podium-figure", children: one.figure }), _jsxs("span", { className: "sk-podium-name", children: [one.name, one.note === undefined ? null : _jsxs("span", { className: "sk-podium-note", children: [" ", one.note] })] }), _jsx("span", { className: "sk-podium-base", children: one.place })] }, one.key))) }));
}
function Winners(p) {
    const { winners } = p;
    return (_jsxs(_Fragment, { children: [_jsx("ul", { className: "sk-winners", "aria-label": winners.label, children: winners.items.map((w) => (_jsxs("li", { ...withOwn(p.own === w.key ? { 'data-sk-viewer': '' } : {}, w.attrs), children: [_jsx("span", { className: "sk-podium-figure", children: w.figure }), _jsx("span", { className: "sk-podium-name", children: w.name })] }, w.key))) }), winners.more === undefined ? null : (_jsx("div", { className: "sk-winners-more", children: _jsx("button", { ...moreProps(winners.more), children: winners.more.label }) }))] }));
}
function Prizes(p) {
    return (_jsx("ul", { className: "sk-prizes", "aria-label": p.prizes.label, children: p.prizes.items.map((prize) => (_jsxs("li", { ...withOwn({}, prize.attrs), children: [prize.figure === undefined ? null : (_jsx("span", { className: "sk-podium-figure", children: prize.figure })), _jsx("span", { className: "sk-podium-name", children: prize.label }), prize.holder === undefined ? null : (_jsx("span", { className: "sk-podium-name", children: prize.holder })), _jsx("span", { className: "sk-prize-state", children: prize.state })] }, prize.key))) }));
}
export function Podium(p) {
    return (_jsxs("div", { className: ['sk-podium-block', p.className].filter(Boolean).join(' '), "data-sk-block": "podium", "data-sk-cheer": p.cheer === false ? 'off' : undefined, "data-testid": p['data-testid'], title: p.title, ...(p.id === undefined ? {} : { id: p.id }), children: [_jsx(Steps, { placed: p.placed, own: p.own, label: p.label, form: p.form }), p.winners === undefined ? null : _jsx(Winners, { winners: p.winners, own: p.own }), p.prizes === undefined ? null : _jsx(Prizes, { prizes: p.prizes })] }));
}
