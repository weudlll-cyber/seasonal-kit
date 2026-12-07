import { pick } from './figureDraw.js';
// Ids 0 .. n-1, each with weight 1.
const equal = (n) => Array.from({ length: n }, (_, id) => [id, 1]);
// "none" (id 0) with `rest` times the weight of each other id: `others / (rest + others)` pick one.
const mostlyNone = (others, rest) => [
    [0, rest],
    ...equal(others + 1).slice(1),
];
// Version 1, frozen: [field, [id, weight] ...] in the code's field order. The counts are the
// families' sizes on 2026-12-07; parts appended later are not here on purpose.
const RANDOM_V1 = [
    ['body', equal(2)],
    ['bottom', equal(5)],
    ['bottomColour', equal(16)],
    ['pattern', equal(5)],
    ['topColour', equal(16)],
    // Drawn below from the 15 colours other than the base.
    ['topSecondColour', equal(15)],
    ['head', equal(2)],
    ['expression', equal(4)],
    ['skin', equal(8)],
    ['hair', equal(10)],
    ['hairColour', equal(11)],
    // 4 beards against 12: 1 in 4.
    ['beard', mostlyNone(4, 12)],
    // 3 glasses against 9: 1 in 4.
    ['glasses', mostlyNone(3, 9)],
    // 5 headwear against 20: 1 in 5.
    ['headwear', mostlyNone(5, 20)],
    ['headwearColour', equal(16)],
    // 1 against 19: 1 in 20.
    ['wheelchair', mostlyNone(1, 19)],
    // 23 items against 23: no item half of the time, the items share the other half.
    ['item', mostlyNone(23, 23)],
];
// FNV-1a over the seed's UTF-16 units: a 32-bit start for the generator.
function hash(seed) {
    let h = 0x811c9dc5;
    for (let i = 0; i < seed.length; i += 1) {
        h ^= seed.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
}
// mulberry32: small, fast and the same in every engine.
function generator(seed) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
// One id by weight, from one draw in [0, 1).
function weighted(rows, draw) {
    let left = draw * rows.reduce((sum, [, w]) => sum + w, 0);
    let at = 0;
    // Walk past whole weights; the last row takes what is left.
    while (at < rows.length - 1 && left >= pick(rows, at)[1]) {
        left -= pick(rows, at)[1];
        at += 1;
    }
    return pick(rows, at)[0];
}
export function randomFigure(seed) {
    const next = generator(hash(seed));
    const spec = Object.fromEntries(RANDOM_V1.map(([field, rows]) => [field, weighted(rows, next())]));
    // The second colour is one of the 15 others: count on from the base, skipping it.
    spec.topSecondColour = (spec.topColour + 1 + spec.topSecondColour) % 16;
    return spec;
}
