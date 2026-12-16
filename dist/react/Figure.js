import { jsx as _jsx } from "react/jsx-runtime";
import { parseFigure } from '../figureCode.js';
import { randomFigure } from '../figureRandom.js';
import { figureSvg } from '../figureSvg.js';
function specOf(p) {
    if (p.spec !== undefined)
        return p.spec;
    const parsed = parseFigure(p.code);
    if (parsed !== undefined)
        return parsed;
    return p.fallbackSeed === undefined ? undefined : randomFigure(p.fallbackSeed);
}
export function Figure(p) {
    const spec = specOf(p);
    if (spec === undefined)
        return null;
    const view = p.view ?? 'full';
    const svg = figureSvg(spec, {
        view,
        ...(p.expression === undefined ? {} : { expression: p.expression }),
        ...(p.pose === undefined ? {} : { pose: p.pose }),
    });
    return (_jsx("img", { className: ['sk-figure', p.className].filter(Boolean).join(' '), src: `data:image/svg+xml,${encodeURIComponent(svg)}`, "data-sk-view": view, style: {
            ...(p.size === undefined ? {} : { height: p.size }),
            width: 'auto',
            aspectRatio: view === 'bust' ? '1 / 1' : '3 / 4',
        }, draggable: false, ...(p.decorative === true ? { alt: '', 'aria-hidden': true } : { alt: p.name }) }));
}
