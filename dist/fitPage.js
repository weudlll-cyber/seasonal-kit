/**
 * @file   src/fitPage.ts
 * @brief  The fit of the screen that fills the page, published on `<html>` for the bars beside it
 *         (K168, v0.60.0).
 *
 * Responsibility: a bar is usually beside the fitted root, not inside it, so it cannot read the
 *                 root's `--fit`. `publishFit(root, box, scale)` sets `--sk-fit-page` on `<html>`
 *                 when the box the root is fitted to fills the page (the page itself, or at least
 *                 half the window's area): ../css/fit.css turns it into `--sk-bar-scale`, which the
 *                 kit's bar, game bar and phase strip grow by above 1 (../css/bar.css). A small
 *                 fitted part does not publish. The last screen to publish owns the property;
 *                 `retractFit(root)` takes it off when that screen's fit stops. `announceFit()` tells
 *                 `document` (`sk-fit-page`) that the page's fit is settled, once per fitting, so what
 *                 depends on the size of the bars, the app header's fold (./react/useHeaderFold), measures
 *                 again (since v0.60.1).
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */
// The screen whose fit `--sk-fit-page` holds now.
let publisher = null;
const fillsPage = (box) => box === document.documentElement ||
    box.clientWidth * box.clientHeight * 2 >= window.innerWidth * window.innerHeight;
export function publishFit(root, box, scale) {
    if (!fillsPage(box))
        return;
    publisher = root;
    document.documentElement.style.setProperty('--sk-fit-page', String(scale));
}
export function announceFit() {
    document.dispatchEvent(new Event('sk-fit-page'));
}
export function retractFit(root) {
    if (publisher !== root)
        return;
    publisher = null;
    document.documentElement.style.removeProperty('--sk-fit-page');
    announceFit();
}
