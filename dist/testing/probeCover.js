// Layers that lie over a screen by design, as a selector.
function layers() {
    return 'dialog, [role=dialog], [role=menu], [role=tooltip], [popover], [aria-modal=true], .sk-menu, .sk-dev-menu-panel, .sk-chat-dock';
}
// What is opened to lie over the page, the kit's own open header menu and development menu included
// (since v0.64.4, owner decision of 2026-12-16): no game declares them.
function opened() {
    return 'dialog[open], [popover], [aria-modal=true], .sk-menu[data-sk-open=true], .sk-dev-menu-panel';
}
// Whether an element paints what is under it away: a picture or drawing, or a box whose background
// is (nearly) solid.
function solid(el) {
    if (el instanceof SVGElement || /^(IMG|VIDEO|CANVAS)$/.test(el.tagName))
        return true;
    const style = getComputedStyle(el);
    if (Number(style.opacity || 1) < 0.9)
        return false;
    if (style.backgroundImage.startsWith('url('))
        return true;
    const colour = style.backgroundColor;
    if (colour === '' || colour === 'transparent')
        return false;
    const alpha = /^rgba\([^)]*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/.exec(colour);
    return alpha === null || Number(alpha[1] ?? alpha[2]) >= 0.9;
}
// The part painted at a point over `target`, where it is one that hides it: the outermost solid box
// between the element hit and the box that holds both. Null where the target itself is seen.
function coverAt(b, target, x, y) {
    // Browsers only; a test's DOM may have no hit test.
    const hit = typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null;
    if (hit === null || target.contains(hit) || hit.contains(target) || !b.shown(hit))
        return null;
    // What is seen there is something opened over the page, whatever solid box holds it (the header
    // around its menu): by design, over the docked chat too.
    const over = hit.closest(opened());
    if (over !== null && !over.contains(target))
        return null;
    let cover = null;
    for (let a = hit; a !== null && !a.contains(target); a = a.parentElement) {
        if (solid(a))
            cover = a;
    }
    return cover;
}
// Whether a cover lies there by design: a layer (`layers`), a sticky part (rows scroll under it) or
// an overlap the game's owner decided on.
function byDesign(r, cover, target, meant) {
    if (cover.closest(layers()) !== null && target.closest(layers()) === null)
        return true;
    for (let a = cover; a !== null && !a.contains(target); a = a.parentElement) {
        if (getComputedStyle(a).position === 'sticky')
            return true;
    }
    return r.isMeant(meant, cover, target) || r.isMeant(meant, target, cover);
}
// The part over two or more of five points of a box: its corners' insides and its middle.
function coverOf(b, target, box) {
    const [left, right] = [box.left + 1, box.right - 1];
    const [top, bottom] = [box.top + 1, box.bottom - 1];
    const points = [
        [left, top],
        [right, top],
        [left, bottom],
        [right, bottom],
        [(left + right) / 2, (top + bottom) / 2],
    ];
    const seen = new Map();
    for (const [x, y] of points) {
        const cover = coverAt(b, target, x, y);
        if (cover === null)
            continue;
        const times = (seen.get(cover) ?? 0) + 1;
        if (times >= 2)
            return cover;
        seen.set(cover, times);
    }
    return null;
}
// How many targets are hit-tested in one step: one, so a step is as long as one target's five
// `elementFromPoint` calls and the pass pauses between any two (BACKLOG 171: a step of 40 took 1178 ms
// on a game's screen). A function, as every part of the probe is: the page gets them by name.
function batch() {
    return 1;
}
// Each piece of an element's text, or a control's box, as far as the reader sees it.
function targetsOf(b, el, control) {
    const boxes = control ? [el.getBoundingClientRect()] : b.textBoxes(el);
    if (boxes.length === 0 || !b.shown(el))
        return [];
    const view = b.meet(b.seenBox(el), b.windowBox());
    return boxes.map((box) => ({ el, box: b.meet(box, view) })).filter(({ box }) => !b.isEmpty(box));
}
// Whether a part's box meets any of the targets' boxes (what is not near one cannot lie over it).
function near(el, targets) {
    const o = el.getBoundingClientRect();
    return targets.some(({ box }) => o.left < box.right && o.right > box.left && o.top < box.bottom && o.bottom > box.top);
}
// The findings of some elements, while the parts that take no pointer and are near one of them take
// one; then each gets its own rule back. Their boxes are read here, in the same step as the hit test:
// the page renders between two steps, and an element gone or moved since would have everything lying
// over it.
function hitTest(b, r, run, picks) {
    const { passing, meant } = run;
    const targets = picks
        .filter(({ el }) => el.isConnected)
        .flatMap(({ el, control }) => targetsOf(b, el, control));
    const lifted = passing.filter((el) => near(el, targets));
    const before = lifted.map((el) => el.style.getPropertyValue('pointer-events'));
    for (const el of lifted)
        el.style.setProperty('pointer-events', 'auto', 'important');
    const found = targets.flatMap(({ el, box }) => {
        const cover = coverOf(b, el, box);
        if (cover === null || byDesign(r, cover, el, meant))
            return [];
        return [b.marked(el, `${b.nameOf(cover)} lies over ${b.nameOf(el)}`)];
    });
    for (const [i, el] of lifted.entries())
        el.style.setProperty('pointer-events', before[i] ?? '');
    return found;
}
function* coveredParts(b, r, meant) {
    const picks = [];
    const passing = [];
    const controls = new Set(b.controls());
    for (const el of document.body.querySelectorAll('*')) {
        yield;
        // A part that takes no pointer is not hit: it takes one while the points are asked.
        if (getComputedStyle(el).pointerEvents === 'none' && solid(el))
            passing.push(el);
        const control = controls.has(el);
        if (targetsOf(b, el, control).length > 0)
            picks.push({ el, control });
    }
    const found = new Set();
    for (let from = 0; from < picks.length; from += batch()) {
        yield;
        for (const one of hitTest(b, r, { passing, meant }, picks.slice(from, from + batch()))) {
            found.add(one);
        }
    }
    return [...found];
}
// Whether a panel holds content beside `aside` (its heading and controls), and whether any is seen.
function contentOf(b, panel, aside) {
    const holds = [panel, ...panel.querySelectorAll('*')].filter((el) => !aside.some((a) => a.contains(el)) &&
        (/^(IMG|SVG|CANVAS|VIDEO)$/i.test(el.tagName) ||
            [...el.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '')));
    if (holds.some((el) => b.shown(el) && !b.isEmpty(b.seenBox(el))))
        return 'seen';
    return holds.length > 0 ? 'hidden' : 'none';
}
// Whether the window or a box around an element shows less than all of it.
function cutFromOutside(b, el) {
    const box = el.getBoundingClientRect();
    const seen = b.meet(b.seenBox(el), b.windowBox());
    return seen.right - seen.left < box.width - 1 || seen.bottom - seen.top < box.height - 1;
}
function* emptyPanels(b) {
    const found = [];
    const panels = '.sk-panel, section, aside, [role=region], dialog, [role=dialog]';
    for (const panel of document.body.querySelectorAll(panels)) {
        yield;
        const heading = panel.querySelector('h1, h2, h3, h4, h5, h6, [role=heading]');
        if (heading === null || !b.shown(panel) || !b.shown(heading))
            continue;
        const controls = b.controls().filter((el) => panel.contains(el) && b.shown(el));
        if (controls.length === 0)
            continue;
        const content = contentOf(b, panel, [heading, ...controls]);
        const list = panel.querySelector('ul, ol, table, tbody, [role=list]') !== null;
        const missing = content === 'hidden' ? !cutFromOutside(b, panel) : content === 'none' && list;
        if (missing) {
            found.push(b.marked(panel, `${b.nameOf(panel)}: a heading and controls, no rows or content`));
        }
    }
    return found;
}
// A row's kind and its first two pieces of text: a rank and a name, say.
function rowKey(row) {
    const walk = document.createTreeWalker(row, 4);
    const pieces = [];
    for (let n = walk.nextNode(); n !== null && pieces.length < 2; n = walk.nextNode()) {
        const text = (n.textContent ?? '').trim();
        if (text !== '')
            pieces.push(text);
    }
    return pieces.length === 0 ? '' : `${row.tagName}.${row.classList[0] ?? ''}|${pieces.join('|')}`;
}
// Pinned: positioned out of its place (the row or its list), or the only row of a list of its own.
function isPinned(row) {
    const list = row.parentElement;
    const positioned = [row, list].some((el) => el !== null && /sticky|fixed|absolute/.test(getComputedStyle(el).position));
    return positioned || list?.children.length === 1;
}
// Whether the reader sees at least half of a row's height.
function halfSeen(b, row) {
    const seen = b.meet(b.seenBox(row), b.windowBox());
    return seen.bottom - seen.top >= row.getBoundingClientRect().height / 2 && !b.isEmpty(seen);
}
function* twinRows(b) {
    const panel = (el) => el.closest('.sk-panel, section, aside, [role=region], dialog') ?? document.body;
    const rows = [];
    for (const row of document.body.querySelectorAll('li, tr, [role=row], [role=listitem]')) {
        yield;
        if (b.shown(row) && halfSeen(b, row) && rowKey(row) !== '')
            rows.push(row);
    }
    const found = [];
    for (const pin of rows.filter(isPinned)) {
        yield;
        const twin = rows.find((row) => row !== pin &&
            !isPinned(row) &&
            row.parentElement !== pin.parentElement &&
            rowKey(row) === rowKey(pin) &&
            panel(row) === panel(pin));
        if (twin !== undefined) {
            found.push(`${b.nameOf(twin)}: the same row twice, in the list and pinned`);
        }
    }
    return found;
}
// The in-page parts this file puts into the probe, by name (./probe injects them with the others).
export const COVER = {
    layers,
    solid,
    opened,
    coverAt,
    byDesign,
    coverOf,
    batch,
    near,
    targetsOf,
    hitTest,
    coveredParts,
    contentOf,
    cutFromOutside,
    emptyPanels,
    rowKey,
    isPinned,
    halfSeen,
    twinRows,
};
