/**
 * @file   showcase/csp.ts
 * @brief  The specs' `test`: every page under the website's `style-src 'self'` (v0.64.6).
 *
 * Responsibility: the built showcase is served with the policy (./vite.config.ts `preview.headers`),
 *                 and a page a spec writes itself (`setContent`) gets the same one. A violation on the
 *                 page or in one of its frames fails the test. A spec's own styles go in the way the
 *                 policy allows: its `<style>` blocks and `addStyleTag` as files of the page's origin,
 *                 its `style="…"` markup through the CSSOM. What the kit's own code writes is left as
 *                 it is, so a style attribute written by it fails. The policy's refusals are counted at every
 *                 moment; while a picture is being taken only the refusal of a style sheet or a style is
 *                 left out: Playwright's own sheet for it, which WebKit refuses under the policy, is the
 *                 harness's, not the page's.
 * Depends on:     @playwright/test, ./policy
 * Source:         new in the kit.
 */
import { expect, test as base, type Locator, type Page } from '@playwright/test';

import { CSP, SHOWCASE_ORIGIN } from './policy.js';

const ORIGIN = SHOWCASE_ORIGIN;
const KEPT = 'data-spec-style';

// Runs while the written page is parsed, before its module scripts: the markup's styles.
const APPLY = `<script>for (const el of document.querySelectorAll('[${KEPT}]')) {
  el.style.cssText = el.getAttribute('${KEPT}'); el.removeAttribute('${KEPT}'); }</script>`;

// The refusal of a style sheet or a style: what Playwright's own sheet for a picture causes in WebKit
// ("Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' does not appear in the
// style-src directive"), as Chromium words it for an inline style and Firefox for `style-src`.
const STYLE_REFUSAL =
  /(?:^Refused to (apply|load) (a |the )?(stylesheet|inline style))|(?:\(style-src)/i;

// Whether a console message is a violation of the website's policy that fails the test. The policy's
// refusals are counted at every moment but one: the refusal of a style sheet or a style while a picture is
// being taken is the harness's own sheet, not the page's; every other message, a refusal of anything else
// among them, is counted in a picture as it is outside one.
export function counted(text: string, shootingNow: boolean): boolean {
  if (!/Content[- ]Security[- ]Policy/i.test(text)) return false;
  return !(shootingNow && STYLE_REFUSAL.test(text));
}

// The browser names a refusal in the console, of the page and of its frames; a listener in the page
// would be gone after `setContent`, which rewrites the document.
function watch(page: Page, seen: string[]): void {
  page.on('console', (message) => {
    if (!counted(message.text(), (shooting.get(page) ?? 0) > 0)) return;
    const at = message.location();
    seen.push(`${message.text().slice(0, 90)} at ${at.url}:${String(at.lineNumber)}`);
  });
}

// Playwright writes a style sheet into the page for every picture in WebKit (it toggles one to sync
// animations, whatever the picture asks for: `shouldToggleStyleSheetToSyncAnimations`), which WebKit
// refuses under the policy: a refusal of the harness's, not of the page's (v0.66.5). No option of a
// picture avoids it (v0.68.0: the audit's rebuild that asked for no sheet was wrong; the nightly
// WebKit run found 47 specs refused), so while a picture is being taken the refusal of a style sheet or a
// style is not counted (`counted`); everything else is, as at every other moment. The refusal reaches the
// console a little after the picture returns: one round trip to the page orders it before the window
// closes (no pause).
const shooting = new WeakMap<Page, number>();
async function taking<T>(page: Page, take: () => Promise<T>): Promise<T> {
  shooting.set(page, (shooting.get(page) ?? 0) + 1);
  try {
    return await take();
  } finally {
    await page.evaluate(() => undefined).catch(() => undefined);
    shooting.set(page, (shooting.get(page) ?? 1) - 1);
  }
}

// Every picture of a page and of a locator (the locators' class is patched once) goes through `taking`,
// so a spec writes `screenshot()` as it always did.
let locatorsGuarded = false;
function guardPictures(page: Page): void {
  const screenshot = page.screenshot.bind(page);
  page.screenshot = (options) => taking(page, () => screenshot(options));
  if (locatorsGuarded) return;
  locatorsGuarded = true;
  const locator = Object.getPrototypeOf(page.locator('html')) as {
    screenshot: (this: Locator, options?: Parameters<Locator['screenshot']>[0]) => Promise<Buffer>;
  };
  const picture = locator.screenshot;
  locator.screenshot = function (this: Locator, options) {
    return taking(this.page(), () => picture.call(this, options));
  };
}

// Puts the spec's own `setContent` and `addStyleTag` in the policy's way.
async function allow(page: Page): Promise<void> {
  const served = new Map<string, { type: string; body: string }>();
  let made = 0;
  const serve = (type: string, body: string): string => {
    const url = `${ORIGIN}/__spec__/${String((made += 1))}`;
    served.set(url, { type, body });
    return url;
  };
  await page.route(`${ORIGIN}/__spec__/**`, async (route) => {
    const file = served.get(route.request().url());
    await route.fulfill({
      status: file === undefined ? 404 : 200,
      contentType: file?.type ?? 'text/plain',
      headers: { 'content-security-policy': CSP },
      body: file?.body ?? '',
    });
  });
  // Playwright's own `setContent` rewrites the document, which keeps its policy and a held clock; a
  // page not yet under the policy goes to an empty one first.
  const setContent = page.setContent.bind(page);
  page.setContent = async (html, options) => {
    const doc = html
      .replace(/<style>([\s\S]*?)<\/style>/g, (_all, css: string) => {
        return `<link rel="stylesheet" href="${serve('text/css', css)}">`;
      })
      .replace(/(\s)style="/g, `$1${KEPT}="`);
    if (!page.url().startsWith(ORIGIN))
      await page.goto(serve('text/html; charset=utf-8', '<!doctype html>'));
    await setContent(`${doc}${APPLY}`, options);
  };
  guardPictures(page);
  const addStyleTag = page.addStyleTag.bind(page);
  page.addStyleTag = (options) =>
    options?.content === undefined
      ? addStyleTag(options)
      : addStyleTag({ url: serve('text/css', options.content) });
}

// `violations` is what the page reported; only ./csp.spec.ts empties it.
export const test = base.extend<{ violations: string[] }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright reads a fixture's needs off this pattern
  violations: async ({}, use) => {
    await use([]);
  },
  page: async ({ page, violations }, use) => {
    watch(page, violations);
    await allow(page);
    await use(page);
    expect(violations, 'no violation of the website policy').toEqual([]);
  },
});

export { expect };
