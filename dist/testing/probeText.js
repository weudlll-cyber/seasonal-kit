// The kit's parts whose size is their own: the start card's title, the result frame's headline
// and the game bar's count (its badge floor).
function kitSizes() {
    return '.sk-start-head h1, .sk-result-head > :is(h1, h2, h3, h4, h5, h6):first-child, .sk-bar-badge';
}
// A custom property's size in px as the page resolves it inside `parent` (a floor is an
// expression, `max(14px, 0.875rem)`), 0 where it is not set there.
function sizeIn(parent, name) {
    if (getComputedStyle(parent).getPropertyValue(name).trim() === '')
        return 0;
    const box = document.createElement('span');
    parent.append(box);
    box.style.fontSize = `var(${name})`;
    const px = Number.parseFloat(getComputedStyle(box).fontSize);
    box.remove();
    return px;
}
// The four tokens in px, smallest first, resolved inside `parent` (so under the same page zoom as the
// text judged there, since v0.58.0); none where the page does not set them all.
function textTokens(parent = document.body) {
    const sizes = ['small', 'body', 'lead', 'title'].map((name) => sizeIn(parent, `--sk-font-size-${name}`));
    return sizes.includes(0) ? [] : sizes;
}
// The sizes an element's text may have: the tokens, and under a fit's scale what the kit's own
// rules make of them (../../css/fit.css).
function allowedSizes(el, tokens) {
    const root = el.closest('[data-sk-fit-scale]');
    // Outside a fitted root (the kit's bars) the scale is the page's fit, `--sk-fit-page` on <html>
    // (../fitPage.ts, since v0.60.0).
    const page = getComputedStyle(document.documentElement).getPropertyValue('--sk-fit-page');
    const scale = root === null ? parseFloat(page) : Number(root.getAttribute('data-sk-fit-scale'));
    if (!Number.isFinite(scale) || scale === 1)
        return [...tokens];
    // Below 1 the token times the scale; above 1 (since v0.58.0, K158) the same, but never past the
    // next larger token (the title's is the ceiling's): css/fit.css `--sk-fit-font-size-*`.
    const scaled = tokens.map((size, i) => Math.min(size * scale, tokens[i + 1] ?? Infinity));
    return [
        ...tokens,
        ...scaled,
        // The floors as the element has them: a component may set its own.
        ...scaled.map((size) => Math.max(size, sizeIn(el, '--sk-floor-text'))),
        Math.max(scaled.at(-1) ?? 0, sizeIn(el, '--sk-floor-display')),
    ];
}
function offScaleText(b, meant = []) {
    if (textTokens().length === 0)
        return [];
    // The tokens as each parent resolves them: a page zoom on a root changes both sides alike.
    const byParent = new Map();
    // The kit's own parts and a game's declared ones, with what they hold.
    const own = [kitSizes(), ...meant].join(', ');
    return [...document.body.querySelectorAll('*')].flatMap((el) => {
        if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || el.closest(own) !== null) {
            return [];
        }
        if (!b.shown(el) || b.textBoxes(el).length === 0)
            return [];
        const parent = el.parentElement ?? document.body;
        const tokens = byParent.get(parent) ?? textTokens(parent);
        byParent.set(parent, tokens);
        const size = Number.parseFloat(getComputedStyle(el).fontSize);
        if (allowedSizes(el, tokens).some((allowed) => Math.abs(allowed - size) <= 0.5))
            return [];
        return [b.marked(el, `${b.nameOf(el)} ${String(Math.round(size * 10) / 10)}px`)];
    });
}
// The rule as one object, in the order the page defines its parts.
export const TEXT = { kitSizes, sizeIn, textTokens, allowedSizes, offScaleText };
