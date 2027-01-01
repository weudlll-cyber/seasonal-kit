import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { LoadState } from './LoadState.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
// The marks of a row, as the data attributes the stylesheet and the scroll box read.
function marks(p, row) {
    const out = { 'data-sk-row': '' };
    if (row.place !== null)
        out['data-sk-place'] = row.place;
    if (p.own === row.key)
        out['data-sk-own'] = '';
    if (row.out === true)
        out['data-sk-out'] = '';
    if (row.moved === true)
        out['data-sk-moved'] = '';
    const medal = row.place;
    if (p.medals === true && medal !== null && medal >= 1 && medal <= 3)
        out['data-sk-medal'] = medal;
    return out;
}
// The group a row opens, if it is the first of its group.
function opening(groups, rows, index) {
    const row = rows[index];
    const group = groups?.find((g) => row !== undefined && g.keys.includes(row.key));
    const before = rows[index - 1];
    if (group === undefined || (before !== undefined && group.keys.includes(before.key)))
        return undefined;
    return group;
}
// The place and, for a row that moved up, the project's words for it, read out and not shown (the triangle is drawn by CSS).
function Place(p) {
    return (_jsxs(_Fragment, { children: [p.row.place, p.row.moved === true && p.c.movedLabel !== undefined ? (_jsx("span", { className: "sk-visually-hidden", children: p.c.movedLabel })) : null] }));
}
function Divider(p) {
    return p.table > 0 ? (_jsx("tr", { className: "sk-rank-divider", role: "separator", "aria-label": p.label, children: _jsx("td", { colSpan: p.table, children: p.label }) })) : (_jsx("li", { className: "sk-rank-divider", children: p.label }));
}
function RowAndDivider(p) {
    return (_jsxs(_Fragment, { children: [p.group === undefined ? null : _jsx(Divider, { label: p.group.label, table: p.table }), p.children] }));
}
function ListRows(p) {
    return (_jsx("ol", { className: "sk-rank-list", "aria-label": p.label, children: p.rows.map((row, i) => {
            const group = opening(p.groups, p.rows, i);
            return (_jsx(RowAndDivider, { group: group, table: 0, children: _jsxs("li", { className: "sk-rank-row", ...marks(p, row), children: [_jsx("span", { className: "sk-rank-place", children: _jsx(Place, { c: p, row: row }) }), _jsx("span", { className: "sk-rank-body", children: p.renderRow(row, i) }), p.renderFigure === undefined ? null : (_jsx("span", { className: "sk-rank-figure", children: p.renderFigure(row, i) }))] }) }, row.key));
        }) }));
}
function TableRows(p) {
    return (_jsxs("table", { className: "sk-rank-table", "aria-label": p.label, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", className: "sk-rank-place", children: p.placeHead }), p.columns.map((c) => (_jsx("th", { scope: "col", "data-sk-align": c.align, children: c.head }, c.id)))] }) }), _jsx("tbody", { children: p.rows.map((row, i) => (_jsx(RowAndDivider, { group: opening(p.groups, p.rows, i), table: p.columns.length + 1, children: _jsxs("tr", { ...marks(p, row), children: [_jsx("th", { scope: "row", className: "sk-rank-place", children: _jsx(Place, { c: p, row: row }) }), p.renderCells(row, i).map((cell, c) => (_jsx("td", { "data-sk-align": p.columns[c]?.align, children: cell }, p.columns[c]?.id ?? c)))] }) }, row.key))) })] }));
}
export function Ranking(p) {
    const stop = useScrollTabStop(undefined, p.label);
    if (p.rows.length === 0 && p.empty !== undefined) {
        return _jsx(LoadState, { status: "empty", children: p.empty });
    }
    const scroll = p.scroll !== false;
    const table = p.form === 'table';
    const inner = table ? _jsx(TableRows, { ...p }) : _jsx(ListRows, { ...p, renderFigure: p.renderFigure });
    const more = p.more === undefined ? null : (_jsx("div", { className: "sk-rank-more", children: _jsx("button", { type: "button", className: "sk-btn", onClick: p.more.onMore, children: p.more.label }) }));
    const shared = {
        id: p.id,
        'data-testid': p['data-testid'],
        title: p.title,
        'data-sk-block': 'ranking',
        'data-sk-form': table ? 'table' : 'list',
        'data-sk-split': p.split === 2 ? '2' : undefined,
    };
    const className = ['sk-ranking', p.className].filter(Boolean).join(' ');
    return scroll ? (_jsxs(ScrollBox, { ...shared, className: className, boxRef: stop, leastRows: p.leastRows ?? 3, children: [inner, more] })) : (_jsxs("div", { ...shared, className: className, children: [inner, more] }));
}
