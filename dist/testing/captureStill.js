// Frames in a row that read the same: the layout, then its paint, then a frame to see that nothing came after.
const STILL_FRAMES = 3;
// Decoded is not rastered: `decode()` answers for the image's own size, and the raster at the size it is drawn at,
// on the window's device scale, is made by the frames after it (an emblem at 1.5 was taken from an earlier raster,
// K361). Two frames are waited for, the second one drawn. Run in the page.
const twoFrames = () => new Promise((done) => {
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            done();
        });
    });
});
export async function waitStill(page, limitMs) {
    if (!(await resting(page, limitMs)))
        return false;
    await page.evaluate(twoFrames);
    return true;
}
function resting(page, limitMs) {
    return page.evaluate(({ frames, limit }) => new Promise((resolve) => {
        // One string for what a person sees of the page, without the parts marked volatile and without the parts
        // that run an animation (the picture is taken with animations disabled, which puts them at their start).
        const read = () => {
            const animated = new Set(document.getAnimations().map((a) => a.effect?.target));
            const parts = [`${String(scrollX)},${String(scrollY)}`];
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT, {
                acceptNode: (el) => el.hasAttribute('data-sk-volatile') || animated.has(el)
                    ? NodeFilter.FILTER_REJECT
                    : NodeFilter.FILTER_ACCEPT,
            });
            for (let el = walker.nextNode(); el; el = walker.nextNode()) {
                const r = el.getBoundingClientRect();
                const s = getComputedStyle(el);
                const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE);
                parts.push([r.x, r.y, r.width, r.height, s.color, s.backgroundColor, s.opacity, s.transform]
                    .concat(own.map((n) => n.textContent ?? ''))
                    .join('|'));
            }
            return parts.join('\n');
        };
        // A picture on its way (not yet loaded; a lazy one that has not been asked for is not waited for).
        const asked = () => [...document.images].filter((i) => i.complete || i.getAttribute('loading') !== 'lazy');
        const loading = () => asked().some((i) => !i.complete);
        // Loaded is not drawn: the decode is waited for, so the picture is not taken from a half-made draw (K332).
        const broken = () => undefined;
        const decoded = () => Promise.all(asked().map((i) => i.decode().catch(broken)));
        const began = performance.now();
        let last = read();
        let same = 0;
        const frame = () => {
            const now = read();
            same = now === last ? same + 1 : 0;
            last = now;
            if (same >= frames && !loading())
                void decoded().then(resolve.bind(null, true));
            else if (performance.now() - began >= limit)
                resolve(false);
            else
                requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }), { frames: STILL_FRAMES, limit: limitMs });
}
