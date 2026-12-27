/**
 * @file   src/figureDraw.ts
 * @brief  The player figure's drawing helpers: SVG elements and movable groups from numbers and
 *         fixed names only (K153).
 *
 * Responsibility: `el` writes one SVG element from a tag and attributes whose values are numbers
 *                 (rounded to two decimals) or strings from the kit's own tables; nothing a user
 *                 typed ever reaches it. `INK` is the dark outline every shape carries (`inked` draws with it). `part`
 *                 writes a movable group: class `sk-fig-<name>`, `data-sk-part`, its pivot (the
 *                 joint) in `data-sk-pivot`, and `transform="translate(pivot) rotate(turn)"`, so
 *                 the group's own drawing has the joint at 0 0 and a later animation only changes
 *                 the rotation (or adds a translation) of a group, never the drawing.
 * Source:         new in the kit (K153).
 */
// The outline of every shape: dark, so the figure reads on a light page; the rim of
// ./figureSvg makes it read on a dark one.
export const INK = '#22202a';
export const SHOE = '#2d2a30';
const text = (v) => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : v);
// Path data or a transform from a template whose values are numbers only (the type says so):
// nums`M ${x} ${y}`, each number rounded to two decimals.
export function nums(strings, ...values) {
    return String.raw({ raw: strings.raw }, ...values.map(text));
}
// The entry at an index the caller has checked (every catalogue id is its index, tested): a miss
// is a bug, so it throws instead of drawing something else.
export function pick(table, i) {
    const found = table[i];
    if (found === undefined)
        throw new RangeError('Not in the figure tables');
    return found;
}
export function el(tag, attrs) {
    const list = Object.entries(attrs).map(([k, v]) => `${k}="${text(v)}"`);
    return `<${tag} ${list.join(' ')}/>`;
}
// The attributes of a filled shape with the dark outline.
export function inked(fill, width = 1.3) {
    return { fill, stroke: INK, 'stroke-width': width, 'stroke-linejoin': 'round' };
}
// A line in a colour: stroked, round ends, no fill.
export function lined(stroke, width) {
    return { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round' };
}
// A thick line with the dark outline around it: the ink drawn wider beneath the colour.
export function outlinedLine(path, colour, width) {
    return (el('path', { d: path, ...lined(INK, width + 2) }) +
        el('path', { d: path, ...lined(colour, width) }));
}
// A movable group with its pivot at the joint.
export function part(name, pivot, body, turn = 0) {
    const [x, y] = pivot;
    const rotate = turn === 0 ? '' : ` rotate(${text(turn)})`;
    return (`<g class="sk-fig-${name}" data-sk-part="${name}" data-sk-pivot="${text(x)} ${text(y)}"` +
        ` transform="translate(${text(x)} ${text(y)})${rotate}">${body}</g>`);
}
// A group that does not move on its own (the torso, the bottom's upper part).
export const still = (name, body) => `<g class="sk-fig-${name}" data-sk-part="${name}">${body}</g>`;
