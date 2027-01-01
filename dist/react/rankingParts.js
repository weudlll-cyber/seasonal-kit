import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { withOwn } from './ownAttrs.js';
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
    return (_jsxs(_Fragment, { children: [p.c.placeText === undefined ? p.row.place : p.c.placeText(p.row, p.index), p.row.moved === true && p.c.movedLabel !== undefined ? (_jsx("span", { className: "sk-visually-hidden", children: p.c.movedLabel })) : null] }));
}
function Divider(p) {
    const hide = p.hidden ? { 'aria-hidden': true } : {};
    return p.table > 0 ? (_jsx("tr", { className: "sk-rank-divider", role: "separator", "aria-label": p.label, ...hide, children: _jsx("td", { colSpan: p.table, children: p.label }) })) : (_jsx("li", { className: "sk-rank-divider", ...hide, children: p.label }));
}
function RowAndDivider(p) {
    return (_jsxs(_Fragment, { children: [p.group === undefined ? null : (_jsx(Divider, { label: p.group.label, table: p.table, hidden: p.hidden })), p.children] }));
}
export function ListRows(p) {
    return (_jsx("ol", { className: "sk-rank-list", "aria-label": p.label, children: p.rows.map((row, i) => (_jsx(RowAndDivider, { group: opening(p.groups, p.rows, i), table: 0, hidden: p.dividerHidden === true, children: _jsxs("li", { ...withOwn({ className: 'sk-rank-row', ...marks(p, row) }, row.attrs), children: [_jsx("span", { className: "sk-rank-place", children: _jsx(Place, { c: p, row: row, index: i }) }), _jsx("span", { className: "sk-rank-body", children: p.renderRow(row, i) }), p.renderFigure === undefined ? null : (_jsx("span", { className: "sk-rank-figure", children: p.renderFigure(row, i) }))] }) }, row.key))) }));
}
const classOf = (column) => column?.className === undefined ? {} : { className: column.className };
export function TableRows(p) {
    return (_jsxs("table", { className: "sk-rank-table", "aria-label": p.label, children: [_jsx("thead", { children: _jsxs("tr", { children: [p.placeColumn ? (_jsx("th", { scope: "col", className: "sk-rank-place", children: p.placeHead })) : null, p.columns.map((c) => (_jsx("th", { scope: "col", "data-sk-align": c.align, ...classOf(c), children: c.head }, c.id)))] }) }), _jsx("tbody", { children: p.rows.map((row, i) => (_jsx(RowAndDivider, { group: opening(p.groups, p.rows, i), table: p.columns.length + (p.placeColumn ? 1 : 0), hidden: p.dividerHidden === true, children: _jsxs("tr", { ...withOwn(marks(p, row), row.attrs), children: [p.placeColumn ? (_jsx("th", { scope: "row", className: "sk-rank-place", children: _jsx(Place, { c: p, row: row, index: i }) })) : null, p.renderCells(row, i).map((cell, c) => (_jsx("td", { "data-sk-align": p.columns[c]?.align, ...classOf(p.columns[c]), children: cell }, p.columns[c]?.id ?? c)))] }) }, row.key))) })] }));
}
