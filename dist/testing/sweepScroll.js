export function scrollToRows(args) {
    const scrollersAbove = (el) => {
        const out = [];
        for (let up = el.parentElement; up !== null; up = up.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(up).overflowY))
                out.push(up);
        }
        out.push(document.scrollingElement ?? document.documentElement);
        return out;
    };
    const rows = [...document.querySelectorAll(args.selector)];
    const last = rows[Math.min(args.least, rows.length) - 1];
    if (last === undefined)
        return;
    // The list's own box, where it scrolls and has more to show: it stays at its top; it is the box that is brought into the window.
    const own = last.closest('.sk-scroll-box');
    const box = own !== null && own.scrollHeight > own.clientHeight + 1 ? own : undefined;
    const target = box ?? last;
    const saved = scrollersAbove(target).map((s) => [s, s.scrollTop]);
    window['__skScrolled'] = saved;
    target.scrollIntoView({ block: 'nearest' });
}
export function restoreScroll() {
    const kept = window;
    for (const [el, top] of kept['__skScrolled'] ?? [])
        el.scrollTop = top;
    delete kept['__skScrolled'];
}
