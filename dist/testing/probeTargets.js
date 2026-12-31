// True when two controls can be seen at the same time: neither hidden or scrolled out of its
// box, and both in the window or both past it (they come into it together).
function seenTogether(b, one, other) {
    const boxes = [one, other].map((el) => (b.shown(el) ? b.reachBox(el) : null));
    if (boxes.some((box) => box === null || b.isEmpty(box)))
        return false;
    return b.inSight(one) === b.inSight(other);
}
// A dense list's link or button: 24 px high and wide, and 4 px (half a pixel of rounding) clear
// all round.
function denseEnough(b, el, r) {
    if (!el.matches('a, button, [role=button]') || el.closest('.sk-dense-list') === null) {
        return false;
    }
    if (Math.min(r.width, r.height) < 23.5)
        return false;
    const clear = (o) => o.top - r.bottom >= 3.5 ||
        r.top - o.bottom >= 3.5 ||
        o.left - r.right >= 3.5 ||
        r.left - o.right >= 3.5;
    return b.controls().every((other) => {
        // Its whole box first, which holds what is seen of it: most are far off, and seeing walks up the tree.
        if (other === el || clear(other.getBoundingClientRect()))
            return true;
        return !seenTogether(b, el, other) || clear(b.reachBox(other));
    });
}
// A game can name the class without the stylesheet and get no error: the finding says which.
function missingStyle(el) {
    const list = el.closest('.sk-dense-list');
    if (list === null || getComputedStyle(list).getPropertyValue('--sk-dense-list') !== '') {
        return '';
    }
    return ' (.sk-dense-list has no style here: load @seasonal/kit/components.css)';
}
// A control a game declared smaller than the least size, still 24 px or more (half a pixel of
// rounding, K33). The selector may name the control or the label that is its target.
function declared(el, target, r, meant) {
    if (Math.min(r.width, r.height) < 23.5)
        return false;
    return meant.some((selector) => el.matches(selector) || target.matches(selector));
}
// True when only part of a control can be seen: its scrolling box or the window's edge runs
// through it. Its size is judged where it is whole, not against what lies past that edge (since
// v0.44.0). One of which nothing is seen is no such case and is judged as it is.
function partlySeen(b, el, r) {
    const seen = b.meet(b.meet(r, b.clipsOf(el).scroll), b.windowBox());
    if (b.isEmpty(seen))
        return false;
    // Half a pixel of rounding, as for the sizes.
    return (seen.top - r.top > 0.5 ||
        seen.left - r.left > 0.5 ||
        r.bottom - seen.bottom > 0.5 ||
        r.right - seen.right > 0.5);
}
function* smallTargets(b, least, meant = []) {
    const found = [];
    for (const el of b.controls()) {
        yield;
        const boxed = el.matches('input[type=checkbox], input[type=radio]');
        const target = (boxed ? el.closest('label') : null) ?? el;
        // Its size first: most controls are large enough, and seeing one walks up the tree.
        const r = target.getBoundingClientRect();
        if (Math.min(r.width, r.height) >= least - 0.5)
            continue;
        if (!b.shown(target) || b.inText(el) || partlySeen(b, target, r))
            continue;
        if (denseEnough(b, target, r))
            continue;
        if (declared(el, target, r, meant))
            continue;
        const size = `${String(Math.round(r.width))}x${String(Math.round(r.height))}`;
        found.push(b.marked(target, `${b.nameOf(target)} ${size}${missingStyle(target)}`));
    }
    return found;
}
// The rules as one object, in the order the page defines them.
export const TARGETS = {
    seenTogether,
    denseEnough,
    missingStyle,
    declared,
    partlySeen,
    smallTargets,
};
