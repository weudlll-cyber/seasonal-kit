/** The button's props: the kit's `sk-btn` class, then the game's. */
export function moreProps(more) {
    return {
        type: 'button',
        className: ['sk-btn', more.className].filter(Boolean).join(' '),
        onClick: more.onMore,
        'aria-expanded': more.expanded,
        'aria-controls': more.controls,
        'data-testid': more['data-testid'],
    };
}
/** The element's props: the game's attributes, then the kit's marks; the class is the kit's, then the game's. */
export function withOwn(kit, attrs) {
    const { className: own, ...rest } = attrs ?? {};
    const { className: base, ...marks } = kit;
    const className = [base, own].filter((c) => typeof c === 'string' && c !== '').join(' ');
    return { ...rest, ...marks, className: className === '' ? undefined : className };
}
