import { PLACING_ROWS } from '../placingRows.js';
import { wholeCount } from './probe.js';
import { restoreScroll, resultLines, scrollToRows } from './sweepResult.js';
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
        const seen = await wholeCount(page, floor.selector, floor.first);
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
