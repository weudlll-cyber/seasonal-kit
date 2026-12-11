// Put into the page as source text, a rule holds its helpers inside itself.
export function signOverlaps(b) {
    // Text of its own or a picture: what a reader sees as content, not a wrapper or a background.
    const isContent = (el) => /^(IMG|SVG|CANVAS|VIDEO|INPUT|SELECT|TEXTAREA)$/i.test(el.tagName) ||
        [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim() !== '');
    // The sign's box in window px, or null where the box has none: the box's bottom border, the strip a box
    // that scrolls keeps (since v0.60.4); a sticky line inside the content is the sign of v0.60.3 and before.
    const signBox = (box) => {
        const s = getComputedStyle(box);
        const after = getComputedStyle(box, '::after');
        const border = Number.parseFloat(s.borderBottomWidth) || 0;
        const line = Number.parseFloat(after.height) || 0;
        const r = box.getBoundingClientRect();
        const inside = after.position === 'sticky';
        const bottom = inside ? r.bottom - border : r.bottom;
        const top = inside ? bottom - line : bottom - border;
        if (bottom - top <= 0)
            return null;
        return {
            top,
            bottom,
            left: r.left + Number.parseFloat(s.borderLeftWidth),
            right: r.right - Number.parseFloat(s.borderRightWidth),
        };
    };
    // The content elements at points across the sign's box, the box itself and its ancestors left out.
    const under = (box, sign) => {
        const found = new Set();
        for (const fx of [0.05, 0.25, 0.5, 0.75, 0.95]) {
            for (const fy of [0.15, 0.5, 0.85]) {
                const x = sign.left + (sign.right - sign.left) * fx;
                const y = sign.top + (sign.bottom - sign.top) * fy;
                if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight)
                    continue;
                for (const el of document.elementsFromPoint(x, y)) {
                    if (el !== box && !el.contains(box) && isContent(el))
                        found.add(el);
                }
            }
        }
        return [...found];
    };
    const found = [];
    for (const box of document.body.querySelectorAll('[data-sk-scrolls="true"]')) {
        if (!b.shown(box))
            continue;
        const at = box.scrollTop;
        const room = box.scrollHeight - box.clientHeight;
        for (const where of ['rest', 'mid', 'end']) {
            if (where === 'mid')
                box.scrollTop = room / 2;
            if (where === 'end')
                box.scrollTop = box.scrollHeight;
            const sign = signBox(box);
            if (sign === null)
                continue;
            for (const el of under(box, sign)) {
                found.push(`${b.nameOf(box)}: ${b.nameOf(el)} lies under the sign (${where})`);
            }
        }
        box.scrollTop = at;
    }
    return found;
}
// A box whose outer height changes when its marks are flipped: its size depends on the sign.
export function signJumps(b) {
    const found = [];
    const marks = ['data-sk-more', 'data-sk-scrolls'];
    for (const box of document.body.querySelectorAll('[data-sk-scrolls="true"]')) {
        if (!b.shown(box))
            continue;
        const before = box.getBoundingClientRect().height;
        const kept = marks.map((m) => box.getAttribute(m));
        for (const m of marks)
            box.setAttribute(m, 'false');
        const after = box.getBoundingClientRect().height;
        marks.forEach((m, i) => {
            const was = kept[i] ?? null;
            if (was === null)
                box.removeAttribute(m);
            else
                box.setAttribute(m, was);
        });
        if (Math.abs(after - before) > 1) {
            found.push(`${b.nameOf(box)}: ${String(Math.round(before))} px with the sign as it is, ${String(Math.round(after))} px with it flipped`);
        }
    }
    return found;
}
export const SIGN = { signOverlaps, signJumps };
