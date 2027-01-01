import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/Panel.tsx
 * @brief  A titled section of a screen: a heading, a body that scrolls where its slot is low, an optional foot (K322).
 *
 * Responsibility: one `<section data-sk-block="panel">` with the kit's card surface (`sk-panel`, `--inset`, `--bare`:
 *                 the `look`), a head (the title as a heading of the level the project gives, and one `aside`), a body
 *                 and a foot held at the panel's foot. The body is a `ScrollBox` (./ScrollBox): where the slot the page
 *                 gives the panel is lower than its content the body scrolls, with the kit's foot shadow, the thin
 *                 scrollbar and the viewer's own row held at its edge; where the panel has no slot of its own (a plain
 *                 page, no fit) the body is as high as its content and nothing scrolls. A body that scrolls is a Tab
 *                 stop named by `label` (else the title where it is text), a `role="region"` while it scrolls
 *                 (./useScrollTabStop). `leastRows` is passed to the box (a list keeps that many rows in sight). The
 *                 panel measures nothing, writes no scale and reads no `--fit`. The heading `level` is the project's:
 *                 the kit never picks it, so a page cannot get a wrong outline silently. A panel with no visible title
 *                 gives `label`, its name. The words are the project's: the panel has none of its own.
 *                 The options a game takes so that a swap changes none of its words or looks (K364, each one's default
 *                 is the block's own): `aria-label` (a name that is not the heading's), `titleId`, `titleLook="plain"`,
 *                 level 1, `scroll={false}` (the body never scrolls and is no Tab stop: a named region as high as its
 *                 content) and a `ref` on the section (React 19's own `ref` prop); `data-testid`, `id`, `role` and every
 *                 other `section` attribute pass through.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ../../css/panel.css (through ../../css/blocks.css)
 * Source:         new in the kit (K322); docs/HANDBOOK.md "Panel"; the surface is `sk-panel` of css/components.css.
 */
import { createElement, useId, } from 'react';
import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
const LOOKS = {
    card: 'sk-panel',
    inset: 'sk-panel sk-panel--inset',
    plain: 'sk-panel sk-panel--bare',
};
// The section's name: its own `aria-label`, else its heading, else the label where there is no heading.
function nameOf(p) {
    if (p.ariaLabel !== undefined)
        return { 'aria-label': p.ariaLabel };
    return p.hasTitle ? { 'aria-labelledby': p.titleId } : { 'aria-label': p.label };
}
function Head(p) {
    const heading = p.title === undefined
        ? null
        : createElement(`h${String(p.level)}`, { className: 'sk-panel-title', id: p.titleId, 'data-sk-title-look': p.titleLook }, p.title);
    if (heading === null && p.aside === undefined)
        return null;
    return (_jsxs("header", { className: "sk-panel-head", children: [heading, p.aside === undefined ? null : _jsx("div", { className: "sk-panel-aside", children: p.aside })] }));
}
export function Panel(p) {
    const { title, level, label, aside, foot, look = 'card', tone, leastRows, className, children, 'aria-label': ariaLabel, titleId: givenId, titleLook = 'caption', scroll = true, ...rest } = p;
    const madeId = useId();
    const titleId = givenId ?? madeId;
    const stop = useScrollTabStop(undefined, label ?? (typeof title === 'string' ? title : undefined));
    const least = leastRows === undefined ? {} : { leastRows };
    return (_jsxs("section", { ...rest, className: [LOOKS[look], 'sk-panel-block', className].filter(Boolean).join(' '), "data-sk-block": "panel", "data-sk-look": look, "data-sk-tone": tone, ...nameOf({ ariaLabel, hasTitle: title !== undefined, label, titleId }), children: [_jsx(Head, { title: title, level: level, titleId: titleId, titleLook: titleLook, aside: aside }), scroll ? (_jsx(ScrollBox, { className: "sk-panel-body", boxRef: stop, ...least, children: children })) : (_jsx("div", { className: "sk-panel-body", children: children })), foot === undefined ? null : _jsx("footer", { className: "sk-panel-foot", children: foot })] }));
}
