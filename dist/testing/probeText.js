// The kit's parts whose size is their own: the start card's title, the result frame's headline
// and the game bar's count (its badge floor).
export function kitSizes() {
    return '.sk-start-head h1, .sk-result-head > :is(h1, h2, h3, h4, h5, h6):first-child, .sk-bar-badge';
}
// A custom property's size in px as the page resolves it inside `parent` (a floor is an
// expression, `max(14px, 0.875rem)`), 0 where it is not set there.
export function sizeIn(parent, name) {
    if (getComputedStyle(parent).getPropertyValue(name).trim() === '')
        return 0;
    const box = document.createElement('span');
    parent.append(box);
    box.style.fontSize = `var(${name})`;
    const px = Number.parseFloat(getComputedStyle(box).fontSize);
    box.remove();
    return px;
}
// The four tokens in px, smallest first, resolved on the page; none where the page does not set
// them all.
export function textTokens() {
    const sizes = ['small', 'body', 'lead', 'title'].map((name) => sizeIn(document.body, `--sk-font-size-${name}`));
    return sizes.includes(0) ? [] : sizes;
}
// The sizes an element's text may have: the tokens, and under a fit's scale what the kit's own
// rules make of them (../../css/fit.css).
export function allowedSizes(el, tokens) {
    const root = el.closest('[data-sk-fit-scale]');
    const scale = Number(root?.getAttribute('data-sk-fit-scale') ?? 1);
    if (!(scale < 1))
        return [...tokens];
    if (root === null)
        return [...tokens];
    const scaled = tokens.map((size) => size * scale);
    return [
        ...tokens,
        ...scaled,
        // The floors as the element has them: a component may set its own.
        ...scaled.map((size) => Math.max(size, sizeIn(el, '--sk-floor-text'))),
        Math.max(scaled.at(-1) ?? 0, sizeIn(el, '--sk-floor-display')),
    ];
}
export function offScaleText(b, meant = []) {
    const tokens = textTokens();
    if (tokens.length === 0)
        return [];
    // The kit's own parts and a game's declared ones, with what they hold.
    const own = [kitSizes(), ...meant].join(', ');
    return [...document.body.querySelectorAll('*')].flatMap((el) => {
        if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || el.closest(own) !== null) {
            return [];
        }
        if (!b.shown(el) || b.textBoxes(el).length === 0)
            return [];
        const size = Number.parseFloat(getComputedStyle(el).fontSize);
        if (allowedSizes(el, tokens).some((allowed) => Math.abs(allowed - size) <= 0.5))
            return [];
        return [b.marked(el, `${b.nameOf(el)} ${String(Math.round(size * 10) / 10)}px`)];
    });
}
// The rule as one object, in the order the page defines its parts.
export const TEXT = { kitSizes, sizeIn, textTokens, allowedSizes, offScaleText };
