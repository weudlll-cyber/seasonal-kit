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
export declare function publishFit(root: HTMLElement, box: HTMLElement, scale: number): void;
export declare function announceFit(): void;
export declare function retractFit(root: HTMLElement): void;
