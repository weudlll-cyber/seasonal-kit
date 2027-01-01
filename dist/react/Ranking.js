import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { LoadState } from './LoadState.js';
import { moreProps } from './ownAttrs.js';
import { ListRows, TableRows } from './rankingParts.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
export function Ranking(p) {
    const stop = useScrollTabStop(undefined, p.label);
    if (p.rows.length === 0 && p.empty !== undefined) {
        return _jsx(LoadState, { status: "empty", children: p.empty });
    }
    const scroll = p.scroll !== false;
    const table = p.form === 'table';
    const inner = table ? (_jsx(TableRows, { ...p, placeHead: p.placeHead, placeColumn: p.placeColumn !== false })) : (_jsx(ListRows, { ...p, renderFigure: p.renderFigure }));
    const more = p.more === undefined ? null : (_jsx("div", { className: "sk-rank-more", children: _jsx("button", { ...moreProps(p.more), children: p.more.label }) }));
    const shared = {
        id: p.id,
        'data-testid': p['data-testid'],
        title: p.title,
        'data-sk-block': 'ranking',
        'data-sk-form': table ? 'table' : 'list',
        'data-sk-split': p.split === 2 ? '2' : undefined,
        'data-sk-names': p.names === 'ellipsis' ? 'ellipsis' : undefined,
    };
    const className = ['sk-ranking', p.className].filter(Boolean).join(' ');
    return scroll ? (_jsxs(ScrollBox, { ...shared, className: className, boxRef: stop, leastRows: p.leastRows ?? 3, children: [inner, more] })) : (
    // A plain box is a Tab stop only while it scrolls: on an other page (css/page.css) a wide table scrolls inside it.
    _jsxs("div", { ...shared, className: className, ref: stop, children: [inner, more] }));
}
