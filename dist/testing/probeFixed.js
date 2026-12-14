export function* fixedOverlaps(b) {
    const found = [];
    for (const root of document.body.querySelectorAll('[data-sk-fit-scale]')) {
        if (!b.shown(root))
            continue;
        const marked = [...root.querySelectorAll('[data-sk-fit-fixed]')];
        const parts = (marked.length > 0 ? marked : [...root.children]).filter((part) => b.shown(part) &&
            part.getBoundingClientRect().height > 0 &&
            !/absolute|fixed|sticky/.test(getComputedStyle(part).position));
        const pairs = parts.flatMap((part, i) => parts.slice(i + 1).map((other) => [part, other]));
        for (const [part, other] of pairs) {
            yield;
            if (part === undefined || other === undefined)
                continue;
            if (part.contains(other) || other.contains(part))
                continue;
            const [a, c] = [part.getBoundingClientRect(), other.getBoundingClientRect()];
            const wide = Math.min(a.right, c.right) - Math.max(a.left, c.left);
            const tall = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
            if (wide > 1 && tall > 1) {
                found.push(`${b.nameOf(root)}: ${b.nameOf(part)} lies over ${b.nameOf(other)} by ${String(Math.round(tall))} px`);
            }
        }
    }
    return found;
}
// A fitted root or one of its fixed parts that is laid out with no height while content stands in it
// (a grid row squeezed to 0 px, a flex item shrunk away): the content is not seen and the fit may not
// call the screen fitting. A finding of the screen, as the fit's own measure counts it as not fitting.
export function* collapsedParts(b) {
    const found = [];
    for (const root of document.body.querySelectorAll('[data-sk-fit-scale]')) {
        // Not `b.shown`: a box with no height is what is looked for.
        if (!root.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
            continue;
        const marked = [...root.querySelectorAll('[data-sk-fit-fixed]')];
        for (const part of [root, ...(marked.length > 0 ? marked : root.children)]) {
            yield;
            const content = part.scrollHeight;
            if (part.clientHeight > 1 || content - part.clientHeight <= 1)
                continue;
            if (part.getClientRects().length === 0)
                continue;
            found.push(`${b.nameOf(part)} is ${String(part.clientHeight)} px high with ${String(content)} px of content`);
        }
    }
    return found;
}
// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const FIXED = { fixedOverlaps, collapsedParts };
