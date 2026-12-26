/**
 * @file   src/fitPage.ts
 * @brief  The fit of the screen that fills the page, published on `<html>` for the bars beside it
 *         (K168, v0.60.0).
 *
 * Responsibility: a bar is usually beside the fitted root, not inside it, so it cannot read the
 *                 root's `--fit`. `publishFit(root, box, scale)` publishes the screen's scale (at least
 *                 1, and only where it changes, since v0.64.0) when the box the root is fitted to fills
 *                 the page (the page itself, or at least half the window's area), in two places and no
 *                 other: `data-sk-fit-page` on `<html>`, which scripts read, and `--sk-fit-page` in the
 *                 kit's own rule for the bars (../css/fit.css turns it into `--sk-bar-scale`, which the
 *                 bar, game bar and phase strip grow by above 1, ../css/bar.css). The property is in that
 *                 rule, not on `<html>`: there it restyled the whole page on every scale a fit tried
 *                 (BACKLOG 158). It is written into the rule through the CSS object model, which a page
 *                 policy without `unsafe-inline` allows (since v0.66.5). There is no other way to give
 *                 it: the prototype dropped the constructed sheet and the property on `<html>` that stood
 *                 in where the page's sheet cannot be read (a sheet of another origin), so there the bars do
 *                 not grow (K261). A small fitted part does not publish. The last screen to publish owns
 *                 the value; `retractFit(root)` takes it off when that screen's fit stops and no other
 *                 starts; a screen whose box stops filling the page takes it off at its next fit, so the value
 *                 does not depend on the window it once had (a capture of the whole page was one: the bars kept
 *                 the scale of the tall window afterwards). `announceFit()` tells `document` (`sk-fit-page`) that the page's fit is settled,
 *                 once per fitting, so what depends on the size of the bars, the app header's fold
 *                 (./react/useHeaderFold), measures again (since v0.60.1).
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */
import { PAGE_FIT_EVENT } from './refit.js';
// The screen whose fit `--sk-fit-page` holds now.
let publisher = null;
const fillsPage = (box) => box === document.documentElement ||
    box.clientWidth * box.clientHeight * 2 >= window.innerWidth * window.innerHeight;
let slot = null;
function find(rules) {
    for (const rule of Array.from(rules)) {
        const found = rule;
        if (found.style?.getPropertyValue('--sk-fit-page'))
            return found;
        const inner = found.cssRules === undefined ? null : find(found.cssRules);
        if (inner !== null)
            return inner;
    }
    return null;
}
function slotOfKit() {
    if (slot?.parentStyleSheet?.ownerNode?.isConnected === true)
        return slot;
    slot = null;
    for (const sheet of Array.from(document.styleSheets)) {
        try {
            slot = find(sheet.cssRules);
        }
        catch {
            // A sheet of another origin cannot be read; the next one may be the kit's.
        }
        if (slot !== null)
            break;
    }
    return slot;
}
// The value for the bars: in the kit's rule, so a write restyles the bars and nothing else. Where the page has no
// readable rule of the kit's there is nowhere to write it.
function give(value) {
    slotOfKit()?.style.setProperty('--sk-fit-page', value ?? '1');
}
// The bars grow above 1 only (css/fit.css: max(1, the fit)), so 1 stands for every smaller scale,
// and the value is written only where it changes.
export function publishFit(root, box, scale) {
    const page = document.documentElement.dataset;
    const value = String(Math.max(1, scale));
    // A screen that no longer fills the page (the window changed, then changed back) takes its value off: the bars
    // follow the page as it is now, not as it once was.
    if (!fillsPage(box)) {
        retractFit(root);
        return;
    }
    publisher = root;
    if (page['skFitPage'] === value)
        return;
    page['skFitPage'] = value;
    give(value);
}
export function announceFit() {
    document.dispatchEvent(new Event(PAGE_FIT_EVENT));
}
// Taken off after the work at hand: a fit that stops and starts again at once (a new signature)
// publishes before that, and the page is not restyled twice for nothing.
export function retractFit(root) {
    if (publisher !== root)
        return;
    publisher = null;
    queueMicrotask(() => {
        if (publisher !== null)
            return;
        delete document.documentElement.dataset['skFitPage'];
        give(null);
        announceFit();
    });
}
