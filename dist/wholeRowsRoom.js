// What each box has set, with what stood there before.
const changes = new WeakMap();
// Sets `value` on `element`, to be taken back or lifted with what `box` has set.
export function set(box, element, property, value) {
    const list = changes.get(box) ?? [];
    list.push([element, property, element.style.getPropertyValue(property)]);
    changes.set(box, list);
    element.style.setProperty(property, value);
}
const write = (element, property, value) => {
    if (value === '')
        element.style.removeProperty(property);
    else
        element.style.setProperty(property, value);
};
export function takeBack(box) {
    for (const [element, property, before] of [...(changes.get(box) ?? [])].reverse()) {
        write(element, property, before);
    }
    changes.delete(box);
}
// Takes it back for the moment; the returned function sets it again.
export function liftRoom(box) {
    const list = changes.get(box) ?? [];
    const now = list.map(([element, property]) => [element, property, element.style.getPropertyValue(property)]);
    for (const [element, property, before] of [...list].reverse())
        write(element, property, before);
    return () => {
        for (const [element, property, value] of now)
            write(element, property, value);
    };
}
// The rows that show whole from the list's start, and the first that does not.
function split(look) {
    const view = look.height - look.pinBottom + 0.5;
    const rows = [...look.rows].sort((a, b) => a.top - b.top);
    return {
        shown: rows.filter((row) => row.bottom <= view),
        next: rows.find((r) => r.bottom > view),
    };
}
const px = (value) => Number.parseFloat(value) || 0;
// Halves the row gaps of the box's column and of the lists that hold its rows.
function closeGaps(box, look) {
    const lists = new Set(look.rows.map((row) => row.element.parentElement));
    for (const element of [box.parentElement, ...lists]) {
        if (element === null)
            continue;
        const gap = px(getComputedStyle(element).rowGap);
        if (gap > 0)
            set(box, element, 'row-gap', `${String(gap / 2)}px`);
    }
}
function halvePadding(box, element) {
    const style = getComputedStyle(element);
    for (const side of ['padding-top', 'padding-bottom']) {
        const value = px(style.getPropertyValue(side));
        if (value > 0)
            set(box, element, side, `${String(value / 2)}px`);
    }
}
// Halves the block paddings of what stands beside the box.
function closePaddings(box) {
    for (const beside of box.parentElement?.children ?? []) {
        if (beside !== box && beside instanceof HTMLElement)
            halvePadding(box, beside);
    }
}
// Halves the block paddings of what stands around the box, up to the first that scrolls or the body.
function closeFrames(box) {
    for (let around = box.parentElement; around !== null; around = around.parentElement) {
        if (around === document.body)
            return;
        if (/auto|scroll/.test(getComputedStyle(around).overflowY))
            return;
        halvePadding(box, around);
    }
}
// Whether the parts around can give the next row its room, and have. The box must go on scrolling:
// a box that stopped would take everything back and scroll again, without end.
function squeeze(box, look) {
    const first = split(look());
    const wanted = first.shown.length;
    const fits = () => split(look()).shown.length > wanted && box.scrollHeight > box.clientHeight + 1;
    closeGaps(box, look());
    if (fits())
        return true;
    closePaddings(box);
    if (fits())
        return true;
    closeFrames(box);
    if (fits())
        return true;
    takeBack(box);
    return false;
}
// Each shown line of rows takes the same share of the room left under the last one; every row of the
// list grows by it, so that any scroll position shows the same.
function spread(box, look) {
    // With sticky rows the rows that count change with the scroll position; a block that is no row
    // cannot take a share. Both keep the cut alone.
    if (look.sticky || look.rows.some((row) => row.block && !row.head))
        return;
    const { shown, next } = split(look);
    const lines = new Set(shown.filter((row) => !row.head).map((row) => Math.round(row.top)));
    const left = look.height - look.pinBottom - Math.max(0, ...shown.map((row) => row.bottom));
    if (next === undefined || lines.size === 0 || left < 1)
        return;
    const share = left / lines.size;
    for (const row of look.rows) {
        if (row.head || !(row.element instanceof HTMLElement))
            continue;
        const property = row.element.tagName === 'TR' ? 'height' : 'min-height';
        set(box, row.element, 'box-sizing', 'border-box');
        set(box, row.element, property, `${String(row.bottom - row.top + share)}px`);
    }
}
export function giveRoom(box, look) {
    const first = split(look());
    const { next } = first;
    if (next === undefined)
        return;
    const view = look().height - look().pinBottom;
    const freed = view - Math.max(0, ...first.shown.map((row) => row.bottom));
    // A row that misses by more than a cut frees is more than half out: the parts keep their room.
    if (next.bottom - view <= freed && squeeze(box, look))
        return;
    spread(box, look());
}
