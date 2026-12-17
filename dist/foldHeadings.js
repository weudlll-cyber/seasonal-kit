/**
 * @file   src/foldHeadings.ts
 * @brief  The fold of a scrolling screen never cuts a part's heading (v0.65.0).
 *
 * Responsibility: `watchFold(box)`, on a box that scrolls as a whole (the docked screen's content): where the
 *                 box's foot would cut a part between its heading and the end of its first row, the strip of
 *                 "More below" reaches up to where the part starts, so the part waits below the fold. Where
 *                 that would leave more than a sixth of the view blank and the heading is whole, the first row is
 *                 cut instead (v0.65.1). A part whose bottom border or padding alone the
 *                 foot would cut gets that room from the top paddings around it, so the fold stands below it
 *                 (v0.65.1). The box keeps its size. It looks again after a resize, new content, a fit and a scroll that came to
 *                 rest. A part more than half the view high is left to be scrolled through. The returned
 *                 function stops it and takes the strip back.
 * Depends on:     ./refit, ./wholeRowsRoom, ./wholeRowsWatch
 * Used by:        ./react/DockedScreen
 * Source:         new in the kit.
 */
import { afterFit } from './refit.js';
import { set, takeBack } from './wholeRowsRoom.js';
import { watchChanges, watchRest } from './wholeRowsWatch.js';
const HEADING = 'h1, h2, h3, h4, h5, h6';
const ROW = 'li, tbody tr, [role="row"], [data-sk-row]';
// What of a part has to show together: from where it starts to the end of its first row.
function spanOf(box, heading) {
    // The part starts with the outermost element the heading opens.
    let start = heading;
    while (start.parentElement !== null && start.parentElement !== box) {
        if (start.parentElement.firstElementChild !== start)
            break;
        start = start.parentElement;
    }
    const first = heading.parentElement?.querySelector(ROW) ?? heading.nextElementSibling ?? heading;
    return {
        top: start.getBoundingClientRect().top,
        head: heading.getBoundingClientRect().bottom,
        bottom: first.getBoundingClientRect().bottom,
    };
}
// How far above its own foot the box has to end so that no part is cut there.
function foldCut(box) {
    const outer = box.getBoundingClientRect();
    const style = getComputedStyle(box);
    const top = outer.top + (Number.parseFloat(style.borderTopWidth) || 0);
    const foot = outer.bottom - (Number.parseFloat(style.borderBottomWidth) || 0);
    const spans = [...box.querySelectorAll(HEADING)].map((heading) => spanOf(box, heading));
    let fold = foot;
    // From the last part up: a fold moved above one part may cut the one before.
    for (const span of spans.reverse()) {
        if (span.top >= fold - 0.5 || span.bottom <= fold + 0.5)
            continue;
        const blank = foot - span.top;
        // A whole heading is not cut: a wide blank band is worse than its first row cut (v0.65.1).
        if (span.head <= fold + 0.5 && blank > (foot - top) / 6)
            continue;
        if (span.top > top && blank <= (foot - top) / 2)
            fold = span.top;
    }
    return foot - fold;
}
const px = (value) => Number.parseFloat(value) || 0;
// How far a part's bottom border is under the foot while all it holds is above it: 0 for none.
function edgeOver(part, foot) {
    const over = part.getBoundingClientRect().bottom - foot;
    if (over <= 0.5)
        return 0;
    const style = getComputedStyle(part);
    const border = px(style.borderBottomWidth);
    return border > 0 && over <= border + px(style.paddingBottom) ? over : 0;
}
// Moves a part whose edge the foot would cut up by taking from the top paddings around it, the outermost
// first: the fold stands below a part's border, never on it (v0.65.1, Cases' winners at 1280 x 630).
function clearEdges(box) {
    const style = getComputedStyle(box);
    const foot = box.getBoundingClientRect().bottom - px(style.borderBottomWidth);
    let worst;
    for (const part of box.querySelectorAll('*')) {
        const over = edgeOver(part, foot);
        if (over > (worst?.over ?? 0))
            worst = { part, over };
    }
    if (worst === undefined)
        return;
    const around = [];
    for (let e = worst.part.parentElement; e !== null && e !== box; e = e.parentElement)
        around.unshift(e);
    let need = Math.ceil(worst.over);
    for (const element of around) {
        const pad = px(getComputedStyle(element).paddingTop);
        const take = Math.min(need, Math.floor(pad / 2));
        if (take > 0)
            set(box, element, 'padding-top', `${String(pad - take)}px`);
        need -= Math.max(0, take);
    }
}
function fit(box) {
    const at = box.scrollTop;
    takeBack(box);
    if (box.dataset['skScrolls'] !== 'true')
        return;
    if (box.scrollTop !== at)
        box.scrollTop = at;
    clearEdges(box);
    const cut = foldCut(box);
    if (cut < 0.5)
        return;
    const strip = Number.parseFloat(getComputedStyle(box).borderBottomWidth) || 0;
    set(box, box, 'border-bottom-width', `${String(strip + cut)}px`);
}
export function watchFold(box) {
    if (typeof ResizeObserver === 'undefined')
        return () => undefined;
    let frame = 0;
    // The height the last pass saw: a box that changes its own size later gets a new pass.
    let seen = 0;
    const now = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        fit(box);
        seen = box.offsetHeight;
    };
    const soon = () => {
        if (frame === 0)
            frame = requestAnimationFrame(now);
    };
    const stopRest = watchRest(box, soon);
    const stopWatching = watchChanges(box, {
        left: () => seen,
        soon,
        now,
        hold: () => undefined,
    });
    now();
    const stopRefit = afterFit(box, now);
    return () => {
        stopRefit();
        cancelAnimationFrame(frame);
        stopRest();
        stopWatching();
        takeBack(box);
    };
}
