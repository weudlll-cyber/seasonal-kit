/**
 * @file   src/testing/sweepAxe.ts
 * @brief  The sweep's axe: which rules run, and the one finding that is left out.
 *
 * Responsibility: `axeFinder(AxeBuilder)` makes the sweep's `axe` from a game's own
 *                 `@axe-core/playwright`: the WCAG 2 A and AA rules and the two landmark rules,
 *                 without the selectors a game excludes. Since v0.43.0 a `target-size` finding on
 *                 a control that the kit's open phone chat sheet lies over in part is left out: the
 *                 sheet takes part of it only while the chat is open, and the same control is
 *                 judged with the sheet closed. `underOpenSheet` runs in the page.
 * Depends on:     @playwright/test (types)
 * Source:         `axeFinder` moved from ./sweep (v0.43.0); seasonal-mini-games e2e/access.spec.ts
 *                 at 9e3c6f3 (the axe tags); the sheet's rule from Mini Games' report on v0.42.1.
 */
import type { Page } from '@playwright/test';

export type AxeFinder = (page: Page) => Promise<readonly string[]>;

// What axe checks in a sweep: the WCAG 2.0 to 2.2 A and AA rules, and the two rules about
// landmarks that the docked screen is held to in the kit's own browser check (since v0.39.0).
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
export const AXE_LANDMARK_RULES = ['region', 'landmark-main-is-top-level'];

// The shape of `@axe-core/playwright`'s builder that is used here.
interface AxeLike {
  // A method, so a builder whose options are typed more narrowly fits.
  options(run: {
    runOnly: { type: 'tag'; values: string[] };
    rules: Record<string, { enabled: boolean }>;
  }): AxeLike;
  exclude: (selector: string) => AxeLike;
  analyze: () => Promise<{
    violations: { id: string; nodes: { target: unknown[] }[] }[];
  }>;
}

export interface AxeFinderOptions {
  // Selectors axe does not look into, e.g. the website's chat frame (since v0.36.0).
  readonly exclude?: readonly string[];
}

// In the page: those of the selectors whose element the open phone chat sheet is painted over in
// part. The sheet's own controls are not among them. Self-contained: it goes into the page as
// source text.
export function underOpenSheet(selectors: readonly string[]): string[] {
  const sheet = document.querySelector(
    '.sk-chat-dock[data-sk-view="phone"][data-sk-open="true"] .sk-chat-dock-body',
  );
  if (sheet === null) return [];
  const over = sheet.getBoundingClientRect();
  return selectors.filter((selector) => {
    const el = document.querySelector(selector);
    if (el === null || sheet.contains(el)) return false;
    const box = el.getBoundingClientRect();
    const left = Math.max(box.left, over.left);
    const right = Math.min(box.right, over.right);
    const top = Math.max(box.top, over.top);
    const bottom = Math.min(box.bottom, over.bottom);
    if (right - left < 1 || bottom - top < 1) return false;
    // The sheet, not something above it, is what is seen where the two meet.
    return sheet.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
  });
}

type Violation = Awaited<ReturnType<AxeLike['analyze']>>['violations'][number];

// A target of a finding as one selector of this page; null for one inside a frame or a shadow root.
const plain = (target: unknown[]): string | null =>
  target.length === 1 && typeof target[0] === 'string' ? target[0] : null;

// The finding without the controls the open sheet covers in part.
async function withoutCovered(page: Page, found: Violation): Promise<Violation> {
  if (found.id !== 'target-size') return found;
  const selectors = found.nodes.flatMap((node) => plain(node.target) ?? []);
  const covered = new Set(await page.evaluate(underOpenSheet, selectors));
  return {
    ...found,
    nodes: found.nodes.filter((node) => !covered.has(plain(node.target) ?? '')),
  };
}

export function axeFinder(
  builder: new (input: { page: Page }) => AxeLike,
  options: AxeFinderOptions = {},
): AxeFinder {
  return async (page) => {
    const tagged = new builder({ page }).options({
      runOnly: { type: 'tag', values: AXE_TAGS },
      rules: Object.fromEntries(AXE_LANDMARK_RULES.map((id) => [id, { enabled: true }])),
    });
    const result = await (options.exclude ?? [])
      .reduce((axe, selector) => axe.exclude(selector), tagged)
      .analyze();
    const judged: Violation[] = [];
    for (const found of result.violations) judged.push(await withoutCovered(page, found));
    return judged
      .filter((v) => v.nodes.length > 0)
      .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.map(String).join(' ')).join(', ')}`);
  };
}
