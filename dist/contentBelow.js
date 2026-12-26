/**
 * @file   src/contentBelow.ts
 * @brief  Whether something real lies below a scrolling box's visible bottom edge (v0.67.2, K227).
 *
 * Responsibility: `contentBelow(box)` answers for the "More below" sign (./scrollMore). The box's scroll height
 *                 also counts what is no content: the box's own bottom padding, a last row's margin, an empty
 *                 band a part leaves, so the sign stood over a list that had nothing more to show (Cases' result
 *                 screens, K222). Content is text, an image or other replaced element, a form control, or an
 *                 element with no element children that draws a background, a border or a shadow (a rule, a
 *                 bar). A container is judged by what it holds: its own padding and its own background under
 *                 its last child are no content. It looks from the last child up and stops at the first
 *                 content, so a long list answers at once; whatever ends above the edge is skipped whole.
 *                 A box with no layout (a test's DOM, where every size is 0) has nothing to ask, and the
 *                 scroll test stands.
 * Depends on:     ./px
 * Source:         new in the kit (v0.67.2).
 */
import { px, runsOver } from './px.js';
// Replaced elements and controls draw something with no text of their own.
const DRAWN = new Set([
    'IMG',
    'SVG',
    'CANVAS',
    'VIDEO',
    'IFRAME',
    'INPUT',
    'TEXTAREA',
    'SELECT',
    'PROGRESS',
    'METER',
]);
const hasText = (el) => Array.from(el.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== '');
const clear = (colour) => colour === '' || colour === 'transparent' || /,\s*0\)$/.test(colour);
const none = (value) => value === '' || value === 'none';
// A leaf that paints itself: a background, a border or a shadow.
function paints(style) {
    if (!clear(style.backgroundColor) || !none(style.backgroundImage))
        return true;
    // A shadow has lengths; "none" does not (and jsdom's default, "currentcolor none", has none).
    if (/\d/.test(style.boxShadow))
        return true;
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    return sides.some((side) => px(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0 &&
        !none(style.getPropertyValue(`border-${side.toLowerCase()}-style`)) &&
        !clear(style.getPropertyValue(`border-${side.toLowerCase()}-color`)));
}
// Whether `el`, which reaches below `edge` (a y in the viewport), holds content there.
function reaches(el, edge) {
    if (DRAWN.has(el.tagName.toUpperCase()))
        return true;
    if (hasText(el))
        return true;
    if (el.children.length === 0)
        return paints(getComputedStyle(el));
    return below(el, edge);
}
// A child with no box of its own (`display: contents`) is looked through.
function below(parent, edge) {
    for (let i = parent.children.length - 1; i >= 0; i--) {
        const el = parent.children[i];
        if (el === undefined)
            continue;
        const rect = el.getBoundingClientRect();
        const own = rect.width > 0 || rect.height > 0;
        // An element that ends above the edge is skipped whole, unless what it holds runs out of it (a flex child
        // with `min-height: 0` shorter than its rows).
        if (own && rect.bottom <= edge && !runsOver(el.scrollHeight, el.clientHeight))
            continue;
        if (!own && getComputedStyle(el).display !== 'contents')
            continue;
        if (own && rect.height === 0)
            continue;
        if (reaches(el, edge))
            return true;
    }
    return false;
}
export function contentBelow(box) {
    const rect = box.getBoundingClientRect();
    if (rect.height === 0)
        return true;
    const root = box === box.ownerDocument.documentElement;
    const edge = (root ? 0 : rect.top + box.clientTop) + box.clientHeight + 1;
    return below(box, edge);
}
