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
// The words ("More below", G6): their box lies inside the scroll box's own bottom strip, and inside what of the box
// shows. They are `position: fixed`, so an ancestor that makes a containing block (a transform, a filter, a perspective
// or a `contain` of layout or paint; a `container-type` makes none, as Chromium resolves it) moves them, and no scroll container clips them.
export function signWords(b) {
    const num = Number.parseFloat;
    const makesBlock = (s) => [s.transform, s.filter, s.perspective, s.backdropFilter].some((v) => !!v && v !== 'none') ||
        /layout|paint|strict|content/.test(s.contain) ||
        /transform|filter|perspective/.test(s.willChange);
    // The padding box of the words' containing block: the viewport unless an ancestor (or the box) makes one.
    const blockOf = (box) => {
        for (let n = box; n; n = n.parentElement) {
            const s = getComputedStyle(n);
            if (!makesBlock(s))
                continue;
            const r = n.getBoundingClientRect();
            return {
                left: r.left + num(s.borderLeftWidth),
                bottom: r.bottom - num(s.borderBottomWidth),
            };
        }
        return { left: 0, bottom: document.documentElement.clientHeight };
    };
    // What of the box shows: its box cut by every ancestor that clips.
    const visible = (box) => {
        const r = box.getBoundingClientRect();
        const v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        for (let n = box.parentElement; n; n = n.parentElement) {
            const s = getComputedStyle(n);
            if (s.overflowX === 'visible' && s.overflowY === 'visible')
                continue;
            const c = n.getBoundingClientRect();
            for (const k of ['left', 'top'])
                v[k] = Math.max(v[k], c[k]);
            for (const k of ['right', 'bottom'])
                v[k] = Math.min(v[k], c[k]);
        }
        return v;
    };
    const found = [];
    for (const box of document.body.querySelectorAll('[data-sk-more="true"]')) {
        if (!b.shown(box))
            continue;
        const words = getComputedStyle(box, '::after');
        if (box.getAttribute('data-sk-edge') === 'cut' && words.content === 'none')
            continue;
        const cb = blockOf(box);
        const left = cb.left + num(words.left);
        const bottom = cb.bottom - num(words.bottom);
        const rect = { left, right: left + num(words.width), top: bottom - num(words.height), bottom };
        const r = box.getBoundingClientRect();
        const gap = num(getComputedStyle(box).borderBottomWidth) || 0;
        const within = (o) => rect.left >= o.left - 1 &&
            rect.right <= o.right + 1 &&
            rect.top >= o.top - 1 &&
            rect.bottom <= o.bottom + 1;
        const show = visible(box);
        const strip = { left: r.left, right: r.right, top: r.bottom - gap, bottom: r.bottom };
        let wrong = within(strip) ? '' : "lie outside the box's bottom strip";
        if (wrong === '' && !within(show))
            wrong = "show outside the box's visible part";
        const px = (e) => `${String(Math.round(e.top))}-${String(Math.round(e.bottom))}`;
        if (wrong !== '')
            found.push(`${b.nameOf(box)}: the words ${wrong} (y: words ${px(rect)}, box ${px(r)}, shows ${px(show)})`);
    }
    return found;
}
export const SIGN = { signOverlaps, signJumps, signWords };
