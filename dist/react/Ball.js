import { jsx as _jsx } from "react/jsx-runtime";
import { useViewMarks } from './dockSight.js';
export function Ball(p) {
    useViewMarks();
    const own = p.color === undefined ? undefined : { '--sk-ball-tone': p.color };
    return (_jsx("span", { className: ['sk-ball', p.className].filter(Boolean).join(' '), role: "img", "aria-label": p.name, "data-sk-tone": p.color === undefined ? (p.tone ?? 'autumn') : undefined, "data-sk-size": p.size ?? 'medium', "data-sk-face": p.face ?? 'disc', style: own, children: _jsx("span", { "aria-hidden": "true", children: p.label }) }));
}
