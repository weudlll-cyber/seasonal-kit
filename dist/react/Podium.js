import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
// Three places are the podium; a fourth is not drawn.
const STEPS = 3;
// The delay between two winners' jumps, in milliseconds.
const STAGGER_MS = 90;
// The step a place stands on: 1, 2, or 3 for the rest, so a tie shares the height of its number.
function stepOf(place) {
    return place <= 1 ? 1 : place === 2 ? 2 : 3;
}
function Steps(p) {
    const form = p.form ?? 'steps';
    return (_jsx("ol", { className: "sk-podium", "data-sk-block": "podium", "data-sk-form": form, "aria-label": p.label, children: p.placed.slice(0, STEPS).map((one) => (_jsxs("li", { className: "sk-podium-step", value: one.place, "data-sk-place": one.place, "data-sk-step": stepOf(one.place), "data-sk-mine": one.key === p.own ? '' : undefined, children: [_jsx("span", { className: "sk-podium-figure", children: p.figure(one) }), _jsx("span", { className: "sk-podium-name", title: one.name, children: one.name }), _jsx("span", { className: "sk-podium-base", children: one.place })] }, one.key))) }));
}
function Winners(p) {
    // The scroll box is a Tab stop and a named region only while it scrolls, as the kit's other boxes are.
    const stop = useScrollTabStop(undefined, p.label);
    return (_jsx(ScrollBox, { className: "sk-podium-winners", leastRows: 1, boxRef: stop, "data-sk-block": "podium", "data-sk-form": "winners", children: _jsx("ul", { className: "sk-podium-winners-list", children: p.winners.map((one, at) => (_jsxs("li", { className: "sk-podium-winner", "data-sk-mine": one.key === p.own ? '' : undefined, style: { '--sk-podium-delay': `${String(at * STAGGER_MS)}ms` }, children: [_jsx("span", { className: "sk-podium-figure", children: p.figure(one) }), _jsx("span", { className: "sk-podium-name", title: one.name, children: one.name })] }, one.key))) }) }));
}
function Prizes(p) {
    return (_jsx("ul", { className: "sk-plain-list sk-podium-prizes", "data-sk-block": "podium", "data-sk-form": "prizes", "aria-label": p.label, children: p.prizes.map((prize) => (_jsxs("li", { children: [_jsx("span", { children: prize.label }), _jsx("span", { className: "sk-podium-prize-state", children: prize.state }), prize.holder === undefined ? null : (_jsx("span", { className: "sk-podium-holder", children: prize.holder }))] }, prize.key))) }));
}
export function Podium(p) {
    if (p.form === 'winners')
        return _jsx(Winners, { ...p });
    if (p.form === 'prizes')
        return _jsx(Prizes, { ...p });
    return _jsx(Steps, { ...p });
}
