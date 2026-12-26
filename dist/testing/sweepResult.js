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
    // The box the rows are in: the nearest ancestor of the kit's part that scrolls and has more to
    // show. It stays at its top; it is the box that is brought into the window.
    const part = last.closest('.sk-result-first');
    const box = scrollersAbove(last).find((s) => part?.contains(s) === true && s.scrollHeight > s.clientHeight + 1);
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
// How many real rows the result's checks look at: the first three (K138).
const FIRST_ROWS = 3;
// Two measures of a kit result's first real rows, in one function, so the choice of the rows is
// written once and sent to the page once (audit 11-5; each function sent to the page carries what it
// uses). Not a panel (`panel` false): where the last of the first rows of the placings ends, from the
// box's top, or null without a kit result or without rows; measured here, not read from the frame's
// own property, so a frame that did not keep it is found out. A panel (`panel` true): how many of its
// first rows its own boxes cut off (a row ending below the panel's first part, or below a box inside
// it that clips), or null for no panel or no rows.
export function rowsMeasure(args) {
    // The first `count` rows of `root` with a box, none of them inside a row already kept.
    const firstRows = (root) => {
        const kept = [];
        for (const row of root.querySelectorAll(args.rows)) {
            if (row.getClientRects().length === 0 || kept.some((k) => k.contains(row)))
                continue;
            kept.push(row);
            if (kept.length === args.count)
                break;
        }
        return kept;
    };
    const floor = () => {
        const places = document.querySelector('.sk-result:not([data-sk-variant="panel"]) .sk-result-places');
        const last = places === null ? undefined : firstRows(places).at(-1);
        if (places === null || last === undefined)
            return null;
        const origin = places.getBoundingClientRect().top - places.scrollTop;
        return Math.ceil(last.getBoundingClientRect().bottom - origin);
    };
    const cut = () => {
        const first = document.querySelector('.sk-result[data-sk-variant="panel"] .sk-result-first');
        const kept = first === null ? [] : firstRows(first);
        if (first === null || kept.length === 0)
            return null;
        const cutOff = (row) => {
            const bottom = row.getBoundingClientRect().bottom;
            for (let up = row.parentElement; up !== null; up = up.parentElement) {
                const clips = up === first || /auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowY);
                if (clips && bottom > up.getBoundingClientRect().bottom + 1)
                    return true;
                if (up === first)
                    break;
            }
            return false;
        };
        return kept.filter(cutOff).length;
    };
    return args.panel ? cut() : floor();
}
// What the first part is made of and where it lies; null for no kit result or a panel.
export function partFacts() {
    const first = document.querySelector('.sk-result:not([data-sk-variant="panel"]) .sk-result-first');
    const head = first?.querySelector('.sk-result-head');
    const places = first?.querySelector('.sk-result-places');
    if (first == null || head == null || places == null)
        return null;
    const reveal = first.querySelector('.sk-result-reveal');
    const px = (value) => Number.parseFloat(value) || 0;
    // What the part's own sizes add up to besides the placings' rows.
    const others = () => {
        const style = getComputedStyle(first);
        const gaps = px(style.rowGap) * (reveal === null ? 1 : 2);
        // The reveal's floor as the page has it (a registered length, css/frames-base.css), not a copy of its 4 rem.
        const floor = reveal === null ? 0 : px(style.getPropertyValue('--sk-reveal-floor'));
        const pad = px(style.paddingTop) + px(style.paddingBottom);
        return pad + head.getBoundingClientRect().height + floor + gaps;
    };
    // The nearest box that scrolls the part, else the page: its room, and the part's top in it.
    const place = () => {
        let scroller = first.parentElement;
        while (scroller !== null && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
            scroller = scroller.parentElement;
        }
        const top = first.getBoundingClientRect().top;
        if (scroller === null)
            return { room: window.innerHeight, top: top + window.scrollY, page: false };
        const inside = top - scroller.getBoundingClientRect().top + scroller.scrollTop;
        const page = document.documentElement.getAttribute('data-sk-view') === 'phone' &&
            scroller.classList.contains('sk-docked-main');
        return { room: scroller.clientHeight, top: inside, page };
    };
    // Side by side (the wide layout) is not this check's.
    const below = reveal === null ||
        places.getBoundingClientRect().top >= reveal.getBoundingClientRect().bottom - 1;
    return {
        others: others(),
        stacked: below,
        height: first.getBoundingClientRect().height,
        ...place(),
    };
}
// The findings for a panel result, or null where the result is no panel (or is only measured).
async function panelLines(page, rows) {
    const cut = await page.evaluate(rowsMeasure, { rows, panel: true, count: FIRST_ROWS });
    if (cut === null)
        return null;
    return cut === 0
        ? []
        : [`the panel cuts ${String(cut)} of its first three placings before it scrolls (K138)`];
}
// The findings for the kit's result frame (none where the part cannot fit the screen). With
// `measure`, "fits" or "scrolls" instead, or nothing where the check does not apply.
export async function resultLines(page, rows, measure = false) {
    // A panel keeps its content's height: its first three rows must be whole before it scrolls.
    const panel = measure ? null : await panelLines(page, rows);
    if (panel !== null)
        return panel;
    const floor = await page.evaluate(rowsMeasure, { rows, panel: false, count: FIRST_ROWS });
    const facts = floor === null ? null : await page.evaluate(partFacts);
    if (floor === null || facts === null || !facts.stacked)
        return [];
    return judge(facts, floor, measure);
}
// What the part's facts say, given the height of its three rows.
function judge(facts, floor, measure) {
    const needed = facts.others + floor;
    const available = facts.room - facts.top;
    // The result scrolls where its floors need more than the screen has, and always in the phone's page, which shows every
    // row: the part is as high as its content there (K261).
    const scrolls = facts.page || needed > available + 1;
    if (measure)
        return [scrolls ? 'scrolls' : 'fits'];
    const bottom = facts.top + facts.height;
    if (scrolls || bottom <= facts.room + 1)
        return [];
    return [
        `the result's first part runs ${String(Math.round(bottom - facts.room))} px past the screen, though head, the reveal's floor and three rows need ${String(Math.round(needed))} of ${String(Math.round(available))} px (K138)`,
    ];
}
