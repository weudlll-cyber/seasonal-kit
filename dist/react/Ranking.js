import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { LoadState } from './LoadState.js';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
// The row's data attributes: the marks as the CSS reads them, and the one the kit's sticky rule keys on.
function rowAttributes(row, own) {
    const marks = row.marks;
    return {
        'data-sk-row': '',
        'data-sk-place': row.place ?? undefined,
        'data-sk-own': row.key === own ? '' : undefined,
        'data-sk-out': marks?.out === true ? '' : undefined,
        'data-sk-moved': marks?.moved === true ? '' : undefined,
        'data-sk-medal': marks?.medal,
    };
}
// The rows in the order of `rows`, a divider with its label before each group; rows in no group come first.
function sections(rows, groups) {
    if (groups === undefined)
        return [{ label: null, rows }];
    const grouped = new Set(groups.flatMap((g) => g.keys));
    const rest = rows.filter((r) => !grouped.has(r.key));
    const parts = groups.map((g) => ({
        label: g.label,
        rows: rows.filter((r) => g.keys.includes(r.key)),
    }));
    return rest.length === 0 ? parts : [{ label: null, rows: rest }, ...parts];
}
function ListRows(p) {
    const columns = p.columns === 2 && p.groups === undefined ? 2 : 1;
    // The rows a column holds when there are two: the count, not a size, so the CSS can fill down first.
    const style = columns === 2
        ? { '--sk-rank-rows': Math.ceil(p.rows.length / 2) }
        : undefined;
    return (_jsx("ol", { className: "sk-rank-list", "aria-label": p.label, "data-sk-columns": columns, style: style, children: sections(p.rows, p.groups).map((part, at) => (_jsx(ListPart, { part: part, p: p }, at))) }));
}
function ListPart(props) {
    const { part, p } = props;
    return (_jsxs(_Fragment, { children: [part.label === null ? null : _jsx("li", { className: "sk-rank-divider", children: part.label }), part.rows.map((row) => (_jsxs("li", { className: "sk-rank-row", ...rowAttributes(row, p.own), children: [_jsx("span", { className: "sk-rank-place", children: row.place }), _jsx("span", { className: "sk-rank-body", children: p.renderRow(row) }), p.figure === undefined ? null : _jsx("span", { className: "sk-rank-figure", children: p.figure(row) })] }, row.key)))] }));
}
function TableRows(p) {
    return (_jsxs("table", { className: "sk-rank-table", "aria-label": p.label, children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { scope: "col", className: "sk-rank-place", children: p.placeHead }), p.heads.map((h) => (_jsx("th", { scope: "col", "data-sk-align": h.align, children: h.head }, h.id)))] }) }), _jsx("tbody", { children: sections(p.rows, p.groups).map((part, at) => (_jsx(TablePart, { part: part, p: p }, at))) })] }));
}
function TablePart(props) {
    const { part, p } = props;
    return (_jsxs(_Fragment, { children: [part.label === null ? null : (_jsx("tr", { className: "sk-rank-divider", children: _jsx("td", { colSpan: p.heads.length + 1, children: part.label }) })), part.rows.map((row) => (_jsxs("tr", { ...rowAttributes(row, p.own), children: [_jsx("th", { scope: "row", className: "sk-rank-place", children: row.place }), p.heads.map((h) => (_jsx("td", { "data-sk-align": h.align, children: p.cell(row, h.id) }, h.id)))] }, row.key)))] }));
}
// The root that scrolls: a `ScrollBox` that is a Tab stop and a region named by the list's label while it scrolls
// (axe `scrollable-region-focusable`), as the kit's other scroll boxes are.
function ScrollRoot(p) {
    const stop = useScrollTabStop(undefined, p.label);
    return (_jsx(ScrollBox, { className: "sk-ranking", leastRows: p.leastRows, boxRef: stop, "data-sk-block": "ranking", "data-sk-form": p.form, children: p.children }));
}
export function Ranking(p) {
    const content = p.state !== undefined ? (_jsx(LoadState, { ...p.state })) : p.form === 'table' ? (_jsx(TableRows, { ...p })) : (_jsx(ListRows, { ...p }));
    const more = p.more === undefined || p.state !== undefined ? null : (_jsx("div", { className: "sk-rank-more", children: _jsx("button", { type: "button", className: "sk-btn", onClick: p.more.onMore, children: p.more.label }) }));
    const form = p.form ?? 'list';
    return p.scroll === false ? (_jsxs("div", { className: "sk-ranking", "data-sk-block": "ranking", "data-sk-form": form, children: [content, more] })) : (_jsxs(ScrollRoot, { label: p.label, form: form, leastRows: p.leastRows ?? 3, children: [content, more] }));
}
