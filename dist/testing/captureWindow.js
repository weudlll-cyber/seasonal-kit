import { ROOT_FONT_EVENT } from '../refit.js';
// The CDP session that holds a page's pixel ratio.
const sessions = new WeakMap();
// A ratio of 1.5 is set after `setViewportSize`, by the protocol (Chromium); a size at 1 needs nothing.
export async function resize(page, size, height = size.height) {
    await page.setViewportSize({ width: size.width, height });
    const scale = size.scale ?? 1;
    const held = sessions.get(page);
    if (scale === 1 && held === undefined)
        return;
    const session = held ?? page.context().newCDPSession(page);
    sessions.set(page, session);
    await (await session).send('Emulation.setDeviceMetricsOverride', {
        width: size.width,
        height,
        deviceScaleFactor: scale,
        mobile: false,
    });
}
// The root font in px, set on the page and told to it.
export function setRootFont(page, px) {
    return page.evaluate(({ event, size }) => {
        document.documentElement.style.fontSize = `${String(size)}px`;
        document.dispatchEvent(new CustomEvent(event, { detail: { fontSize: size } }));
    }, { event: ROOT_FONT_EVENT, size: px });
}
