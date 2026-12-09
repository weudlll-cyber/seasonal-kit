// The switch points, in rem: the px value at a 16 px root font divided by 16 (K155's list).
export const SWITCH_REM = {
    phoneWidth: 56.25,
    step640: 40,
    step600: 37.5,
    step400: 25,
    step360: 22.5,
    signedInAs: 100,
    lowStrip: 47.5,
    lowSheet: 40,
};
// The root font's size in px, 16 where it cannot be read (a test DOM, a font set to nothing).
export function rootFontPx() {
    const px = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return Number.isFinite(px) && px > 0 ? px : 16;
}
// The decision, from a window size and the root font size, all in px.
export function readView(width, height, rootPx) {
    const w = width / rootPx;
    const h = height / rootPx;
    // Portrait is a height at least the width, as the media query has it (a square is a phone).
    const view = w >= SWITCH_REM.phoneWidth && width > height ? 'desktop' : 'phone';
    return {
        view,
        marks: {
            'data-sk-under-640': w <= SWITCH_REM.step640,
            'data-sk-under-600': w <= SWITCH_REM.step600,
            'data-sk-under-400': w <= SWITCH_REM.step400,
            'data-sk-under-360': w < SWITCH_REM.step360,
            'data-sk-two-columns': w >= SWITCH_REM.phoneWidth,
            'data-sk-signed-in-as': w >= SWITCH_REM.signedInAs,
            'data-sk-low-strip': h < SWITCH_REM.lowStrip,
            'data-sk-low-sheet': h <= SWITCH_REM.lowSheet,
        },
    };
}
const readNow = () => readView(window.innerWidth, window.innerHeight, rootFontPx());
// The window's size in px as a 16 px root font would show it (what the px-counting code compares).
export const viewWidthPx = () => (window.innerWidth * 16) / rootFontPx();
export const viewHeightPx = () => (window.innerHeight * 16) / rootFontPx();
function mark(reading) {
    const root = document.documentElement;
    root.setAttribute('data-sk-view', reading.view);
    for (const [name, on] of Object.entries(reading.marks)) {
        if (on)
            root.setAttribute(name, '');
        else
            root.removeAttribute(name);
    }
}
function unmark() {
    const root = document.documentElement;
    root.removeAttribute('data-sk-view');
    for (const name of Object.keys(readNow().marks))
        root.removeAttribute(name);
}
const listeners = new Set();
function update() {
    const reading = readNow();
    mark(reading);
    for (const listener of listeners)
        listener(reading.view);
}
// Marks the page now and follows it until the returned function is called; the last one to go
// takes the marks off. The listener hears the view once at once (the window may have changed since
// the first render) and on every change.
export function watchView(listener = () => undefined) {
    if (listeners.size === 0) {
        window.addEventListener('resize', update);
        document.addEventListener('sk-root-font', update);
    }
    listeners.add(listener);
    update();
    return () => {
        listeners.delete(listener);
        if (listeners.size > 0)
            return;
        window.removeEventListener('resize', update);
        document.removeEventListener('sk-root-font', update);
        unmark();
    };
}
// The view now, with no marking (the first render of a component reads it).
export const viewNow = () => readNow().view;
