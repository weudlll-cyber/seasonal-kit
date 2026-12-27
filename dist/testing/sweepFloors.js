import { PLACING_ROWS } from '../placingRows.js';
import { restoreScroll, resultLines, scrollToRows } from './sweepResult.js';
// How many of the items lie wholly inside the window and inside every box that scrolls them (the
// first `leading` run only, with `leading`). A plain measurement: no rule of the kit's own is in it.
function wholeIn(args) {
    const fits = (el) => {
        const r = el.getBoundingClientRect();
        if (r.top < -0.5 || r.bottom > window.innerHeight + 0.5)
            return false;
        for (let up = el.parentElement; up !== null; up = up.parentElement) {
            if (!/auto|scroll|hidden|clip/.test(getComputedStyle(up).overflowY))
                continue;
            const box = up.getBoundingClientRect();
            if (r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5)
                return false;
        }
        return true;
    };
    const items = [...document.querySelectorAll(args.selector)];
    if (!args.leading)
        return items.filter(fits).length;
    const first = items.findIndex((el) => !fits(el));
    return first < 0 ? items.length : first;
}
const sameSize = (one, other) => one.width === other.width && one.height === other.height;
const holds = (floor, at) => (floor.fonts ?? [16]).includes(at.font) &&
    (floor.sizes ?? [at.size]).some((s) => sameSize(s, at.size));
// What this look shows too few of.
export async function floorLines(page, floors, at) {
    // The kit's result frame must not scroll where its first part fits the screen (K138).
    const rows = floors.find((f) => f.first === true)?.selector ?? PLACING_ROWS;
    const lines = await resultLines(page, rows);
    for (const floor of floors.filter((f) => holds(f, at))) {
        // A top-n floor counts after the result's own scroller has brought the rows into the window
        // (since v0.50.1, K138); the scroll is put back for the checks that follow.
        if (floor.first === true) {
            await page.evaluate(scrollToRows, { selector: floor.selector, least: floor.least });
        }
        const seen = await page.evaluate(wholeIn, {
            selector: floor.selector,
            leading: floor.first === true,
        });
        if (floor.first === true)
            await page.evaluate(restoreScroll);
        if (seen < floor.least) {
            const what = floor.first === true ? 'of the first ' : 'of at least ';
            lines.push(`too few in sight: ${floor.selector}: ${String(seen)} ${what}${String(floor.least)} (${floor.decision})`);
        }
    }
    return lines;
}
// The floors that none of these looks would check.
export function uncheckedFloors(floors, looks) {
    return floors.filter((floor) => !looks.some((at) => holds(floor, at)));
}
// True where the floor names sizes and none of these looks has one of them.
export function leftOut(floor, looks) {
    const named = floor.sizes;
    if (named === undefined || named.length === 0)
        return false;
    return !looks.some((at) => named.some((size) => sameSize(size, at.size)));
}
