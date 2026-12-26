import { sizeName } from './screens.js';
export function sharedSetup(run, options = {}) {
    return { run, perSize: options.perSize === true };
}
// The screens in the order they are walked, those of one shared setup together at the place of the
// first of them.
export function unitsOf(screens) {
    const units = [];
    const byHandle = new Map();
    for (const screen of screens) {
        if (screen.shared !== undefined && (screen.setup !== undefined || screen.setupPerSize)) {
            throw new Error(`${screen.name} has its own setup and a shared one: it has one of them`);
        }
        const unit = screen.shared === undefined ? undefined : byHandle.get(screen.shared);
        if (unit !== undefined) {
            unit.push(screen);
            continue;
        }
        const first = [screen];
        units.push(first);
        if (screen.shared !== undefined)
            byHandle.set(screen.shared, first);
    }
    return units;
}
// The looks one run of a setup serves: all of them, or each window size's.
export function setupGroups(perSize, looks) {
    if (!perSize)
        return [looks];
    const bySize = new Map();
    for (const look of looks) {
        const key = sizeName(look.size);
        bySize.set(key, [...(bySize.get(key) ?? []), look]);
    }
    return [...bySize.values()];
}
