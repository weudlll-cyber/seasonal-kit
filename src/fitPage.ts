/**
 * @file   src/fitPage.ts
 * @brief  The fit of the screen that fills the page, published on `<html>` for the bars beside it
 *         (K168, v0.60.0).
 *
 * Responsibility: a bar is usually beside the fitted root, not inside it, so it cannot read the
 *                 root's `--fit`. `publishFit(root, box, scale)` sets `--sk-fit-page` on `<html>`
 *                 (at least 1, and only where it changes, since v0.64.0) when the box the root is
 *                 fitted to fills the page (the page itself, or at least
 *                 half the window's area): ../css/fit.css turns it into `--sk-bar-scale`, which the
 *                 kit's bar, game bar and phase strip grow by above 1 (../css/bar.css). A small
 *                 fitted part does not publish. The last screen to publish owns the property;
 *                 `retractFit(root)` takes it off when that screen's fit stops and no other starts. `announceFit()` tells
 *                 `document` (`sk-fit-page`) that the page's fit is settled, once per fitting, so what
 *                 depends on the size of the bars, the app header's fold (./react/useHeaderFold), measures
 *                 again (since v0.60.1).
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */

// The screen whose fit `--sk-fit-page` holds now.
let publisher: HTMLElement | null = null;

const fillsPage = (box: HTMLElement): boolean =>
  box === document.documentElement ||
  box.clientWidth * box.clientHeight * 2 >= window.innerWidth * window.innerHeight;

// The bars grow above 1 only (css/fit.css: max(1, the fit)), so 1 stands for every smaller scale:
// a custom property on `<html>` restyles the whole page, and it is written only where it changes.
export function publishFit(root: HTMLElement, box: HTMLElement, scale: number): void {
  const { style } = document.documentElement;
  const value = String(Math.max(1, scale));
  if (publisher === root && style.getPropertyValue('--sk-fit-page') === value) return;
  if (!fillsPage(box)) return;
  publisher = root;
  if (style.getPropertyValue('--sk-fit-page') !== value) style.setProperty('--sk-fit-page', value);
}

export function announceFit(): void {
  document.dispatchEvent(new Event('sk-fit-page'));
}

// Taken off after the work at hand: a fit that stops and starts again at once (a new signature)
// publishes before that, and the page is not restyled twice for nothing.
export function retractFit(root: HTMLElement): void {
  if (publisher !== root) return;
  publisher = null;
  queueMicrotask(() => {
    if (publisher !== null) return;
    document.documentElement.style.removeProperty('--sk-fit-page');
    announceFit();
  });
}
