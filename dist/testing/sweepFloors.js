import { wholeCount } from './probe.js';
const sameSize = (one, other) => one.width === other.width && one.height === other.height;
const holds = (floor, at) => (floor.fonts ?? [16]).includes(at.font) &&
    (floor.sizes ?? [at.size]).some((s) => sameSize(s, at.size));
// What this look shows too few of.
export async function floorLines(page, floors, at) {
    const lines = [];
    for (const floor of floors.filter((f) => holds(f, at))) {
        const seen = await wholeCount(page, floor.selector, floor.first);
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
