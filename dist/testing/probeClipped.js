// True when a box between the element and the root, the root included, scrolls: its content is
// reachable.
function clipsInside(el, root) {
    for (let a = el.parentElement; a !== null; a = a.parentElement) {
        const style = getComputedStyle(a);
        if (/auto|scroll/.test(`${style.overflowX} ${style.overflowY}`))
            return true;
        if (a === root)
            break;
    }
    return false;
}
// True when the element or a box between it and the root (not the root) cuts its text on purpose by
// `text-overflow: ellipsis`, as a name does after its first characters (K177): what passes that box's
// edge is no part the root cuts, since the ellipsis box cuts it and says so.
function ellipsed(el, root) {
    for (let a = el; a !== null && a !== root; a = a.parentElement) {
        const style = getComputedStyle(a);
        if (style.textOverflow === 'ellipsis' && /hidden|clip/.test(style.overflowX))
            return true;
    }
    return false;
}
// True when something cuts the element by design: a box that scrolls it, or an ellipsis.
function heldBack(el, root) {
    return clipsInside(el, root) || ellipsed(el, root);
}
// How far the font of a first line stands above its line box: half of what the text's box is
// taller than the line height. None where the line height is `normal`.
function ascentRise(el, first) {
    const line = Number.parseFloat(getComputedStyle(el).lineHeight);
    return line > 0 ? Math.max(0, (first.bottom - first.top - line) / 2) : 0;
}
// An SVG element that is not seen: asked first, since one that draws nothing (a gradient's stop) has
// no box or transform to ask for.
function unseenSvg(b, el) {
    return el instanceof SVGElement && !b.shown(el);
}
// The first part of a fitted root that reaches outside its padding box, where `overflow: hidden`
// cuts. Content that only runs into the root's own padding is still seen, so it does not count.
function* outsideOf(b, root) {
    // The root's client box is in page px, its rect in window px: one unit under a page zoom.
    const u = b.unit(root);
    for (const el of root.querySelectorAll('*')) {
        yield;
        if (unseenSvg(b, el))
            continue;
        // Read for each part: the page may have moved since the last one.
        const box = root.getBoundingClientRect();
        const left = box.left + root.clientLeft * u;
        const top = box.top + root.clientTop * u;
        const past = (r, above = 0) => r.left < left - 1.5 ||
            r.top < top - 1.5 - above ||
            r.right > left + root.clientWidth * u + 1.5 ||
            r.bottom > top + root.clientHeight * u + 1.5;
        const [first, ...rest] = b.textBoxes(el);
        const own = b.drawnBox(el);
        const rise = first === undefined ? 0 : ascentRise(el, first);
        // An inline element's own box is as high as its font, like its first line's.
        const inline = getComputedStyle(el).display === 'inline';
        const over = (own !== null && past(own, inline ? rise : 0)) ||
            rest.some((r) => past(r)) ||
            (first !== undefined && past(first, rise));
        // Whether it is seen is asked last: most parts lie inside, and `shown` walks up the tree.
        if (over && b.shown(el) && !heldBack(el, root))
            return b.nameOf(el);
    }
    return null;
}
function* clippedFits(b) {
    const found = [];
    for (const root of document.body.querySelectorAll('[data-sk-fit-scale]')) {
        const part = b.shown(root) ? yield* outsideOf(b, root) : null;
        if (part !== null)
            found.push(`${b.nameOf(root)} cuts ${part}`);
    }
    return found;
}
// Fitted screens that scroll where the guarantee says they fit: a desktop window of 1024x600 or
// more at the default root font (K168). Counted by the box that scrolls, the page's included. A
// mark on a box that holds everything is none (since v0.65.1): a game's own rule on the mark may
// give the room back, and then nothing scrolls.
function fitScrolls(b) {
    const html = document.documentElement;
    const plain = parseFloat(getComputedStyle(html).fontSize) <= 16;
    const room = window.innerWidth >= 1024 && window.innerHeight >= 600;
    if (!plain || !room || html.getAttribute('data-sk-view') === 'phone')
        return [];
    return [...document.querySelectorAll('[data-sk-fit="scroll"]')]
        .filter((e) => e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth)
        .map((e) => `${b.nameOf(e)} scrolls`);
}
// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const CLIPPED = {
    clipsInside,
    ellipsed,
    heldBack,
    ascentRise,
    unseenSvg,
    outsideOf,
    clippedFits,
    fitScrolls,
};
