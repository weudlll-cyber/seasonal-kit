/**
 * @file   src/fitPage.ts
 * @brief  The fit of the screen that fills the page, published on `<html>` for the bars beside it
 *         (K168, v0.60.0).
 *
 * Responsibility: a bar is usually beside the fitted root, not inside it, so it cannot read the
 *                 root's `--fit`. `publishFit(root, box, scale)` publishes the screen's scale (at least
 *                 1, and only where it changes, since v0.64.0) when the box the root is fitted to fills
 *                 the page (the page itself, or at least half the window's area): as
 *                 `data-sk-fit-page` on `<html>`, which scripts read, and as `--sk-fit-page` for the
 *                 kit's bars alone (../css/fit.css turns it into `--sk-bar-scale`, which the bar, game
 *                 bar and phase strip grow by above 1, ../css/bar.css). Since v0.64.0 the property is in
 *                 a rule of the kit's own for those bars, not on `<html>`: there it restyled the whole
 *                 page on every scale a fit tried (BACKLOG 158). Since v0.66.5 it is written into that rule
 *                 (../css/fit.css) through the CSS object model, which a page policy without `unsafe-inline`
 *                 allows: WebKit refused the constructed sheet the first version used there. A page that does
 *                 not hold the kit's rule gets that sheet, and a browser without constructed style
 *                 sheets has it on `<html>` as before. A small fitted part does not publish. The last
 *                 screen to publish owns the value; `retractFit(root)` takes it off when that screen's
 *                 fit stops and no other starts. `announceFit()` tells `document` (`sk-fit-page`) that
 *                 the page's fit is settled, once per fitting, so what depends on the size of the bars,
 *                 the app header's fold (./react/useHeaderFold), measures again (since v0.60.1).
 * Source:         new in the kit (owner decision of 2026-12-09, K168).
 */

// The screen whose fit `--sk-fit-page` holds now.
let publisher: HTMLElement | null = null;

const fillsPage = (box: HTMLElement): boolean =>
  box === document.documentElement ||
  box.clientWidth * box.clientHeight * 2 >= window.innerWidth * window.innerHeight;

// The bars that grow with the page's fit (../css/fit.css has the same three).
const BARS = ':where(.sk-header, .sk-game-bar, .sk-phase-strip)';
// The kit's one rule for them.
let sheet: CSSStyleSheet | null = null;

// The kit's own rule for the bars in a style sheet the page loaded (../css/fit.css: it declares
// `--sk-fit-page`), found once; a sheet from another origin or a rule inside `@layer` or `@media` is
// looked at the same way. Written through the CSS object model, which a page policy without
// `unsafe-inline` leaves alone: WebKit refuses a constructed sheet there (v0.66.5).
type Slot = { style: CSSStyleDeclaration; parentStyleSheet: CSSStyleSheet | null };
let slot: Slot | null = null;

function find(rules: CSSRuleList): Slot | null {
  for (const rule of Array.from(rules)) {
    const found = rule as Partial<Slot> & { cssRules?: CSSRuleList };
    if (found.style?.getPropertyValue('--sk-fit-page')) return found as Slot;
    const inner = found.cssRules === undefined ? null : find(found.cssRules);
    if (inner !== null) return inner;
  }
  return null;
}

function slotOfKit(): Slot | null {
  if (slot?.parentStyleSheet?.ownerNode?.isConnected === true) return slot;
  slot = null;
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      slot = find(sheet.cssRules);
    } catch {
      // A sheet of another origin cannot be read; the next one may be the kit's.
    }
    if (slot !== null) break;
  }
  return slot;
}

// The value for the bars: in the kit's rule, so a write restyles the bars and nothing else.
function give(value: string | null): void {
  const own = slotOfKit();
  if (own !== null) {
    own.style.setProperty('--sk-fit-page', value ?? '1');
    return;
  }
  const { style } = document.documentElement;
  if (typeof CSSStyleSheet === 'undefined' || !('replaceSync' in CSSStyleSheet.prototype)) {
    if (value === null) style.removeProperty('--sk-fit-page');
    else style.setProperty('--sk-fit-page', value);
    return;
  }
  sheet ??= new CSSStyleSheet();
  sheet.replaceSync(value === null ? '' : `${BARS} { --sk-fit-page: ${value}; }`);
  // A game's own list of sheets keeps the kit's.
  if (!document.adoptedStyleSheets.includes(sheet)) {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }
}

// The bars grow above 1 only (css/fit.css: max(1, the fit)), so 1 stands for every smaller scale,
// and the value is written only where it changes.
export function publishFit(root: HTMLElement, box: HTMLElement, scale: number): void {
  const page = document.documentElement.dataset;
  const value = String(Math.max(1, scale));
  if (publisher === root && page['skFitPage'] === value) return;
  if (!fillsPage(box)) return;
  publisher = root;
  if (page['skFitPage'] === value) return;
  page['skFitPage'] = value;
  give(value);
}

// The event the page's fit is settled by: ./react/useHeaderFold measures again on it.
export const FIT_PAGE_EVENT = 'sk-fit-page';

export function announceFit(): void {
  document.dispatchEvent(new Event(FIT_PAGE_EVENT));
}

// Taken off after the work at hand: a fit that stops and starts again at once (a new signature)
// publishes before that, and the page is not restyled twice for nothing.
export function retractFit(root: HTMLElement): void {
  if (publisher !== root) return;
  publisher = null;
  queueMicrotask(() => {
    if (publisher !== null) return;
    delete document.documentElement.dataset['skFitPage'];
    give(null);
    announceFit();
  });
}
