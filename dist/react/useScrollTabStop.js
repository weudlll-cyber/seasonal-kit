/**
 * @file   src/react/useScrollTabStop.ts
 * @brief  React hook: a box that scrolls inside itself is a Tab stop while it scrolls.
 *
 * Responsibility: a watched element gets `tabindex="0"` while it scrolls: its content is taller
 *                 than it and its computed `overflow-y` lets it (`auto` or `scroll`; since
 *                 v0.39.1, a clipped or showing overflow is no scrolling), or, since v0.49.3, its
 *                 content is wider than it and its `overflow-x` lets it. It has none otherwise,
 *                 so a screen at rest has no extra stop (axe `scrollable-region-focusable`,
 *                 WCAG 2.1.1). The hook looks again when the box's size changes and when its
 *                 content, style or class does (the screen's scale, a new line). The hook answers
 *                 a ref callback (since v0.40.0): put it on a box that may render later, and it
 *                 watches from the moment the box is there until it leaves. With a ref of the
 *                 caller's instead, it watches the box that ref holds when the component mounts.
 *                 A scrolling ancestor is added to the size observer in the next frame (since v0.63.0,
 *                 BACKLOG 154): an observation added inside the observer's own delivery is the browser's
 *                 "ResizeObserver loop" notice.
 *                 Without a ResizeObserver (a test's DOM) it does nothing. The box names itself
 *                 and, since v0.68.0 (K291), carries `data-sk-scroll-stop` while it is a stop, which the kit's focus
 *                 ring is drawn by (a stop of an ancestor has `data-sk-ancestor-stop`).
 *                 Exported for games since v0.39.0. A second argument, a name (since v0.48.1,
 *                 ResultFrame's reveal), makes the box a `role="region"` with that
 *                 `aria-label` while it scrolls and neither otherwise. Since v0.52.1 a box that stops
 *                 scrolling (so stops being a Tab stop) leaves no scrolling ancestor with nothing
 *                 to focus: that ancestor becomes a Tab stop, unnamed (`settleAncestors` below; its name is the
 *                 game's). Since v0.53.0 the box is marked `data-sk-scrolling` for a moment after each
 *                 scroll (./scrollingMark), so the thin scrollbar of the result's boxes shows while they
 *                 move (K141). Since v0.68.0 (K292) it also marks the box's own row `data-sk-own-held` while it is
 *                 held at an edge (./ownHeld).
 * Source:        seasonal-mini-games apps/web/src/components/scrollTabStop.ts (feat/kit-0.22),
 *                 as a hook; the style and the class are watched too.
 */
import { useCallback, useEffect, useRef } from 'react';
import { runsOver } from '../px.js';
import { watchOwnHeld } from './ownHeld.js';
import { clearScrolling, markScrolling } from './scrollingMark.js';
// What follows was ./ancestorStop until v0.67.1.
// A box that stops scrolling stops being a Tab stop, and an ancestor that still scrolls may then hold nothing
// focusable at all, which axe flags (`scrollable-region-focusable`; v0.52.1, BACKLOG and DECISIONS name the
// screen that showed it). `settleAncestors(box)` looks at every ancestor of the box up
// to the page: one that scrolls with no focusable element in it is given `tabindex="0"` and the mark
// `data-sk-ancestor-stop`; one the kit marked before that no longer needs it (it stopped scrolling, or something
// focusable is in it again, the watched box among them) is released. The kit sets no name: the box is the game's,
// and a name is the game's too (`aria-label` on it, and a role if it wants one; ADOPTION says so).
// `releaseAncestors(box)` takes back every stop it set when the box goes.
const MARK = 'data-sk-ancestor-stop';
// On a watched box while it is a Tab stop; an ancestor's stop carries `MARK` instead.
const STOP_MARK = 'data-sk-scroll-stop';
// What a keyboard can reach (a stop made in an ancestor counts: it is one).
const FOCUSABLE = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'summary',
    '[contenteditable="true"]',
    '[tabindex]:not([tabindex="-1"])',
].join(',');
// A pixel of rounding is no scrolling; nor is content a box cuts or lets show. A box scrolls on either axis
// (since v0.49.3): sideways only, a wide table in a narrow box, is a stop too.
const scrolls = (el) => {
    const style = getComputedStyle(el);
    return ((runsOver(el.scrollHeight, el.clientHeight) && /auto|scroll/.test(style.overflowY)) ||
        (runsOver(el.scrollWidth, el.clientWidth) && /auto|scroll/.test(style.overflowX)));
};
const hasFocusable = (el) => [...el.querySelectorAll(FOCUSABLE)].some((inner) => inner.getClientRects().length > 0);
function ancestorsOf(box) {
    const out = [];
    for (let up = box.parentElement; up !== null; up = up.parentElement) {
        if (up === document.body || up === document.documentElement)
            break;
        out.push(up);
    }
    return out;
}
// The ancestors that scroll, so the caller can watch their size too.
function settleAncestors(box) {
    const scrolling = [];
    for (const up of ancestorsOf(box)) {
        const needs = scrolls(up) && !hasFocusable(up);
        if (scrolls(up))
            scrolling.push(up);
        if (needs && !up.hasAttribute('tabindex')) {
            up.tabIndex = 0;
            up.setAttribute(MARK, '');
        }
        else if (!needs && up.hasAttribute(MARK)) {
            up.removeAttribute('tabindex');
            up.removeAttribute(MARK);
        }
    }
    return scrolling;
}
function releaseAncestors(box) {
    for (const up of ancestorsOf(box)) {
        if (!up.hasAttribute(MARK))
            continue;
        up.removeAttribute('tabindex');
        up.removeAttribute(MARK);
    }
}
// Watches one box until the returned function is called.
function watch(el, name) {
    if (typeof ResizeObserver === 'undefined')
        return undefined;
    let live = true;
    const update = () => {
        const scrolling = scrolls(el);
        if (scrolling)
            el.tabIndex = 0;
        else
            el.removeAttribute('tabindex');
        // The mark the kit's focus ring is drawn by (../../css/shell.css, K291): a box it made a Tab stop has the ring.
        el.toggleAttribute(STOP_MARK, scrolling);
        // An ancestor that still scrolls must not be left with nothing to focus (since v0.52.1).
        for (const ancestor of settleAncestors(el)) {
            if (watchedAncestors.has(ancestor))
                continue;
            watchedAncestors.add(ancestor);
            requestAnimationFrame(() => {
                if (live)
                    sizes.observe(ancestor);
            });
        }
        // A box given a name is a named region only while it is a stop (a stop with no role and no
        // name is read as nothing); the attributes are not in the watched filter, so no loop.
        const label = name();
        if (label === undefined)
            return;
        if (scrolling) {
            el.setAttribute('role', 'region');
            el.setAttribute('aria-label', label);
        }
        else {
            el.removeAttribute('role');
            el.removeAttribute('aria-label');
        }
    };
    const sizes = new ResizeObserver(update);
    // The outer size: a scroll box's strip and the fold's cut change only the inside.
    sizes.observe(el, { box: 'border-box' });
    // The scrolling ancestors are looked at too (since v0.52.1, `settleAncestors`).
    const watchedAncestors = new Set();
    const content = new MutationObserver(update);
    content.observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
    });
    // The box is being scrolled for a moment: its scrollbar shows (since v0.53.0, K141).
    const scrolled = () => {
        markScrolling(el);
    };
    el.addEventListener('scroll', scrolled, { passive: true });
    // The own row held at an edge is marked while the box is watched (../../css/scroll-box.css, K292).
    const stopHeld = watchOwnHeld(el);
    update();
    return () => {
        live = false;
        stopHeld();
        el.removeEventListener('scroll', scrolled);
        clearScrolling(el);
        sizes.disconnect();
        content.disconnect();
        releaseAncestors(el);
    };
}
export function useScrollTabStop(box, 
// Since v0.48.1: a name; while the box scrolls it is also `role="region"` with this
// `aria-label` (read when it is looked at, so a new name is taken at the next look).
label) {
    const named = useRef(label);
    named.current = label;
    const name = useCallback(() => named.current, []);
    useEffect(() => {
        const el = box?.current;
        return el === null || el === undefined ? undefined : watch(el, name);
    }, [box, name]);
    // React calls what this returns when the box leaves.
    return useCallback((el) => (el === null ? undefined : watch(el, name)), [name]);
}
