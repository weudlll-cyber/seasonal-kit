// The kit's parts whose size is their own: the start card's title, the result frame's headline
// and the game bar's count (its badge floor).
function kitSizes() {
    return '.sk-start-head h1, .sk-result-head > :is(h1, h2, h3, h4, h5, h6):first-child, .sk-bar-badge';
}
// The size in px of each CSS size inside its element (a floor is an expression, `max(14px, 0.875rem)`).
// All the measuring spans are put in before the first is read (since v0.61.0): one style pass for the
// page, where one a span made a pass of the probe take most of a second on a large screen.
function resolved(asks) {
    const boxes = asks.map(([parent, size]) => {
        const box = document.createElement('span');
        box.style.fontSize = size;
        parent.append(box);
        return box;
    });
    const sizes = boxes.map((box) => Number.parseFloat(getComputedStyle(box).fontSize));
    for (const box of boxes)
        box.remove();
    return sizes;
}
// True where the page sets all four tokens inside `parent`.
function hasTokens(parent) {
    const style = getComputedStyle(parent);
    return ['small', 'body', 'lead', 'title'].every((name) => style.getPropertyValue(`--sk-font-size-${name}`).trim() !== '');
}
// What each parent resolves: the four tokens, smallest first (so under the same page zoom as the text
// judged there, since v0.58.0), and the kit bars' scale there, `--sk-bar-scale` (1 where nothing sets
// it), so a header that took a scale of its own is read as it is.
function inParents(parents) {
    const sizes = [
        ...['small', 'body', 'lead', 'title'].map((name) => `var(--sk-font-size-${name})`),
        'calc(var(--sk-bar-scale, 1) * 1000px)',
    ];
    const px = resolved(parents.flatMap((parent) => sizes.map((size) => [parent, size])));
    return new Map(parents.map((parent, i) => {
        const at = i * sizes.length;
        return [parent, { tokens: px.slice(at, at + 4), bar: (px[at + 4] ?? 1000) / 1000 }];
    }));
}
// The sizes an element's text may have: the tokens, and under a scale what the kit's own rules make
// of them (../../css/fit.css): the fitted root's, or outside one the page's fit, and the bars' (`bar`,
// since v0.60.2).
// `floors`: the text and display floor as the element has them (a component may set its own).
function allowedSizes(el, tokens, bar, floors) {
    const root = el.closest('[data-sk-fit-scale]');
    // Outside a fitted root the scale is the page's fit, `--sk-fit-page` on <html> (../fitPage.ts,
    // since v0.60.0).
    const page = getComputedStyle(document.documentElement).getPropertyValue('--sk-fit-page');
    const own = root === null ? parseFloat(page) : Number(root.getAttribute('data-sk-fit-scale'));
    const scales = [own, bar].filter((scale) => Number.isFinite(scale) && scale !== 1);
    // Below 1 the token times the scale; above 1 (since v0.58.0, K158) the same, but never past the
    // next larger token (the title's is the ceiling's): css/fit.css `--sk-fit-font-size-*`.
    const scaled = scales.flatMap((scale) => tokens.map((size, i) => Math.min(size * scale, tokens[i + 1] ?? Infinity)));
    if (scaled.length === 0)
        return [...tokens];
    return [
        ...tokens,
        ...scaled,
        ...scaled.map((size) => Math.max(size, floors[0] ?? 0)),
        ...scales.map((_, i) => Math.max(scaled[(i + 1) * tokens.length - 1] ?? 0, floors[1] ?? 0)),
    ];
}
function offScaleText(b, meant = []) {
    if (!hasTokens(document.body))
        return [];
    // The kit's own parts and a game's declared ones, with what they hold.
    const own = [kitSizes(), ...meant].join(', ');
    const texts = [...document.body.querySelectorAll('*')].filter((el) => el.namespaceURI === 'http://www.w3.org/1999/xhtml' &&
        el.closest(own) === null &&
        b.shown(el) &&
        b.textBoxes(el).length > 0);
    const parentOf = (el) => el.parentElement ?? document.body;
    // The tokens as each parent resolves them: a page zoom on a root changes both sides alike.
    const parents = [...new Set(texts.map(parentOf))].filter(hasTokens);
    const byParent = inParents(parents);
    const floorSizes = ['var(--sk-floor-text)', 'var(--sk-floor-display)'];
    const floors = resolved(texts.flatMap((el) => floorSizes.map((size) => [el, size])));
    return texts.flatMap((el, i) => {
        const seen = byParent.get(parentOf(el)) ?? { tokens: [], bar: 1 };
        const size = Number.parseFloat(getComputedStyle(el).fontSize);
        const may = allowedSizes(el, seen.tokens, seen.bar, floors.slice(i * 2, i * 2 + 2));
        if (may.some((allowed) => Math.abs(allowed - size) <= 0.5))
            return [];
        return [b.marked(el, `${b.nameOf(el)} ${String(Math.round(size * 10) / 10)}px`)];
    });
}
// The rule as one object, in the order the page defines its parts.
export const TEXT = { kitSizes, resolved, hasTokens, inParents, allowedSizes, offScaleText };
