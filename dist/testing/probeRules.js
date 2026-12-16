// The kit's own ellipses, meant to hide the end of a line: the chat bar's newest message.
function kitEllipses() {
    return '.sk-chat-bar-newest';
}
// True where the text ends in an ellipsis on purpose (since v0.60.6): the nearest box around it (or it
// itself) that clips with `overflow: hidden` or `clip` has `text-overflow: ellipsis`. The game chose to
// show the end of the line as dots, which is no cut; a text cut by a clip without one still is.
function endsInEllipsis(el) {
    for (let a = el; a !== null && a !== document.body; a = a.parentElement) {
        const style = getComputedStyle(a);
        if (/hidden|clip/.test(`${style.overflowX} ${style.overflowY}`)) {
            return style.textOverflow === 'ellipsis';
        }
    }
    return false;
}
// True where a text lies wholly in the part of a list box that the kit's whole-row cut holds back
// (`--sk-scroll-cut`, ../wholeRows): the row is left out on purpose, not cut (since v0.64.0).
function heldBack(b, el, text) {
    for (let a = el.parentElement; a !== null && a !== document.body; a = a.parentElement) {
        const cut = Number.parseFloat(a.style.getPropertyValue('--sk-scroll-cut')) || 0;
        if (cut > 0 && text.top >= b.paddingBox(a).bottom - 1.5)
            return true;
    }
    return false;
}
// True when a hard clip takes more than a pixel and a half off a text box that a scroll shows.
function isCut(b, el, boxes) {
    if (el.closest(kitEllipses()) !== null || endsInEllipsis(el))
        return false;
    const { scroll, hard } = b.clipsOf(el);
    return boxes.some((box) => {
        const seen = b.meet(box, scroll);
        if (seen.right - seen.left < 1 || seen.bottom - seen.top < 1)
            return false;
        if (heldBack(b, el, seen))
            return false;
        const left = b.meet(seen, hard);
        const lostX = seen.right - seen.left - Math.max(0, left.right - left.left);
        const lostY = seen.bottom - seen.top - Math.max(0, left.bottom - left.top);
        return lostX > 1.5 || lostY > 1.5;
    });
}
// What a cut-text finding says of the cut (since v0.64.4): the nearest ancestor that takes some of
// the text (its name, box, overflow and containment), the text's box, and the fit's mark on the screen
// then (`data-sk-fit`, "none yet" before the fit has settled once).
function cutBy(b, el, boxes) {
    const px = (r) => `${String(Math.round(r.left))},${String(Math.round(r.top))} ${String(Math.round(r.right - r.left))}x${String(Math.round(r.bottom - r.top))}`;
    const fit = el.closest('[data-sk-fit]')?.getAttribute('data-sk-fit') ?? 'none yet';
    for (let a = el; a !== null && a !== document.body; a = a.parentElement) {
        const style = getComputedStyle(a);
        if (!/hidden|clip/.test(`${style.overflowX} ${style.overflowY}`))
            continue;
        const inside = b.paddingBox(a);
        const text = boxes.find((box) => {
            const left = b.meet(box, inside);
            return (box.right - box.left - Math.max(0, left.right - left.left) > 1.5 ||
                box.bottom - box.top - Math.max(0, left.bottom - left.top) > 1.5);
        });
        if (text === undefined)
            continue;
        const name = b.nameOf(a).replace(/ (".*|\{row \d+\})$/, '');
        return `, cut by ${name} (box ${px(inside)}, overflow ${style.overflowX}/${style.overflowY}, contain ${style.contain || 'none'}), text ${px(text)}, fit ${fit}`;
    }
    return `, fit ${fit}`;
}
// Every element whose own text a hard clip cuts.
function* cutText(b) {
    const found = [];
    for (const el of document.body.querySelectorAll('*')) {
        yield;
        // Its own text first: most elements have none, and `shown` walks up the tree.
        const boxes = b.textBoxes(el);
        if (boxes.length > 0 && b.shown(el) && isCut(b, el, boxes)) {
            found.push(b.marked(el, `${b.nameOf(el)}${cutBy(b, el, boxes)}`));
        }
    }
    return found;
}
// The outermost of the boxes that `past` names, each with where it reaches.
function* outermost(b, past) {
    const marked = new Set();
    const out = [];
    for (const el of document.body.querySelectorAll('*')) {
        yield;
        // What runs on inside one of the kit's ellipses is hidden by it: only the ellipsis box
        // itself can lie outside.
        if (el.parentElement !== null && el.parentElement.closest(kitEllipses()) !== null)
            continue;
        const r = el.getBoundingClientRect();
        // Where it reaches first: most boxes reach nowhere, and `shown` walks up the tree.
        const where = r.width < 1 ? null : past(el, r);
        if (where === null || !b.shown(el))
            continue;
        if (el.parentElement !== null && marked.has(el.parentElement)) {
            marked.add(el);
        }
        else if (!b.clipsOf(el).scrolls) {
            marked.add(el);
            out.push(b.marked(el, `${b.nameOf(el)} ${where}`));
        }
    }
    return out;
}
function wideBoxes(b, width) {
    return outermost(b, (_el, r) => r.right <= width + 1 && r.left >= -1
        ? null
        : `${String(Math.round(r.left))}..${String(Math.round(r.right))}`);
}
// A box lying across the top or the bottom edge; one wholly outside is put away on purpose.
function edgeBoxes(b, height) {
    const page = document.scrollingElement ?? document.documentElement;
    const still = page.scrollHeight <= height + 1;
    return outermost(b, (el, r) => {
        const fixed = getComputedStyle(el).position === 'fixed';
        const top = r.top + (fixed ? 0 : page.scrollTop);
        const above = top < -1 && top + r.height > 1;
        const below = (still || fixed) && r.bottom > height + 1 && r.top < height - 1;
        return above || below
            ? `y ${String(Math.round(r.top))}..${String(Math.round(r.bottom))}`
            : null;
    });
}
function inFlow(el) {
    return ['', 'static', 'relative'].includes(getComputedStyle(el).position);
}
// An overlap a game's owner decided on: the control (or a box around it) over that part.
function isMeant(meant, control, other) {
    return meant.some((m) => control.closest(m.control) !== null && other.closest(m.over) !== null);
}
// The part beside the control, or beside a box around it, that lies in the same place, those a
// game declared apart.
function overlapOf(b, control, meant) {
    const mine = b.seenBox(control);
    let node = control;
    while (node !== document.body && node.parentElement !== null && inFlow(node)) {
        const found = [...node.parentElement.children].find((other) => other !== node &&
            // Its whole box first, which holds what is seen of it: most lie apart.
            b.crosses(mine, other.getBoundingClientRect()) &&
            b.shown(other) &&
            inFlow(other) &&
            getComputedStyle(other).display !== 'inline' &&
            b.crosses(mine, b.seenBox(other)) &&
            !isMeant(meant, control, other));
        if (found !== undefined)
            return found;
        node = node.parentElement;
    }
    return null;
}
function* overlaps(b, meant) {
    const found = [];
    for (const control of b.controls()) {
        yield;
        if (!b.shown(control) || b.inText(control))
            continue;
        const other = overlapOf(b, control, meant);
        if (other !== null) {
            found.push(b.marked(control, `${b.nameOf(control)} over ${b.nameOf(other)}`));
        }
    }
    return found;
}
// The rules as one object, in the order the page defines them.
export const RULES = {
    kitEllipses,
    endsInEllipsis,
    heldBack,
    isCut,
    cutBy,
    cutText,
    outermost,
    wideBoxes,
    edgeBoxes,
    inFlow,
    isMeant,
    overlapOf,
    overlaps,
};
