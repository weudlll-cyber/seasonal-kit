/**
 * @file   src/react/useResultBox.ts
 * @brief  React hook: the result's first part is as high as the box it scrolls in (v0.52.1, K138).
 *
 * Responsibility: put on the first part (a ref callback), it finds the nearest ancestor that
 *                 scrolls vertically (`overflow-y` auto or scroll; the page itself is none) at any
 *                 depth, with any landmark between (a game's own `<main>`), and sets
 *                 `--sk-result-box` on the first part: that box's client height less where the
 *                 first part starts in it (a bar above it, padding) and the box's bottom padding.
 *                 css/frames.css uses it as the first part's height. Before the measure, without
 *                 script, in the page, or where no height can be taken, the property is absent and
 *                 the CSS keeps `100dvh - var(--sk-result-top)` as before. It measures again when
 *                 the box, the first part or anything in the box changes size, class or style.
 *                 A box as tall as the window or taller, or one whose height follows its content
 *                 (it would grow with the first part, without end), is no measure: the property
 *                 goes and the hook stops looking at that box. It sets the property only when the
 *                 value differs. Reused: the ResizeObserver and MutationObserver pair and the
 *                 ref-callback form of ./useScrollTabStop and ./usePlacingsFloor.
 * Source:         new in the kit; Seasonal Mini Games sweep run 47226553425 and Seasonal Cases
 *                 SC-N23 (2026-12-04).
 */
import { useCallback } from 'react';
const PROPERTY = '--sk-result-box';
// The nearest ancestor that scrolls vertically; the document is the page, not a box.
function scrollBoxOf(el) {
    for (let up = el.parentElement; up !== null; up = up.parentElement) {
        if (up === document.body || up === document.documentElement)
            return null;
        if (/auto|scroll/.test(getComputedStyle(up).overflowY))
            return up;
    }
    return null;
}
// What the box has for the part, from the part's top down to the box's padding edge, or null.
function roomIn(box, part) {
    const start = part.getBoundingClientRect().top -
        box.getBoundingClientRect().top -
        box.clientTop +
        box.scrollTop;
    const padding = Number.parseFloat(getComputedStyle(box).paddingBottom) || 0;
    const room = Math.floor(box.clientHeight - start - padding);
    return room > 0 ? room : null;
}
function watch(part) {
    if (typeof ResizeObserver === 'undefined')
        return undefined;
    // A box that has been as tall as the window is not looked at again (see the header).
    let given = null;
    let watched = null;
    const set = (value) => {
        if (part.style.getPropertyValue(PROPERTY) === value)
            return;
        if (value === '')
            part.style.removeProperty(PROPERTY);
        else
            part.style.setProperty(PROPERTY, value);
    };
    // The value for the box there is now, or '' for none.
    const valueFor = (box) => {
        if (box === null || box === given)
            return '';
        const room = roomIn(box, part);
        if (room === null)
            return '';
        if (box.clientHeight >= document.documentElement.clientHeight) {
            given = box;
            return '';
        }
        return `${String(room)}px`;
    };
    const measure = () => {
        const box = scrollBoxOf(part);
        if (box !== watched) {
            watched = box;
            look(box);
        }
        set(valueFor(box));
    };
    const sizes = new ResizeObserver(measure);
    const content = new MutationObserver(measure);
    // The part, and the box with what is in it: a bar above the part, the box's own size.
    function look(box) {
        sizes.disconnect();
        content.disconnect();
        sizes.observe(part);
        if (box === null)
            return;
        sizes.observe(box);
        content.observe(box, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class'],
        });
    }
    measure();
    return () => {
        sizes.disconnect();
        content.disconnect();
        part.style.removeProperty(PROPERTY);
    };
}
export function useResultBox() {
    return useCallback((part) => (part === null ? undefined : watch(part)), []);
}
