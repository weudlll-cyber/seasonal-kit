/**
 * @file   showcase/csp.ts
 * @brief  The specs' `test`: every page under the website's `style-src 'self'` (v0.64.6).
 *
 * Responsibility: the built showcase is served with the policy (./vite.config.ts `preview.headers`),
 *                 and a page a spec writes itself (`setContent`) gets the same one. A violation on the
 *                 page or in one of its frames fails the test. A spec's own styles go in the way the
 *                 policy allows: its `<style>` blocks and `addStyleTag` as files of the page's origin,
 *                 its `style="…"` markup through the CSSOM. What the kit's own code writes is left as
 *                 it is, so a style attribute written by it fails.
 * Depends on:     @playwright/test, ./policy
 * Source:         new in the kit.
 */
import { expect, test as base, type Page } from '@playwright/test';

import { CSP } from './policy.js';

const ORIGIN = 'http://localhost:4317';
const KEPT = 'data-spec-style';

// Runs while the written page is parsed, before its module scripts: the markup's styles.
const APPLY = `<script>for (const el of document.querySelectorAll('[${KEPT}]')) {
  el.style.cssText = el.getAttribute('${KEPT}'); el.removeAttribute('${KEPT}'); }</script>`;

async function watch(page: Page, seen: string[]): Promise<void> {
  await page.exposeBinding('__skCsp', (_source, text: string) => {
    seen.push(text);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { __skCsp: (text: string) => void }).__skCsp;
      report(`${event.violatedDirective} at ${event.sourceFile}:${String(event.lineNumber)}`);
    });
  });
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
  page.setContent = async (html, options) => {
    const doc = html
      .replace(/<style>([\s\S]*?)<\/style>/g, (_all, css: string) => {
        return `<link rel="stylesheet" href="${serve('text/css', css)}">`;
      })
      .replace(/(\s)style="/g, `$1${KEPT}="`);
    const standards = doc.trimStart().toLowerCase().startsWith('<!doctype')
      ? ''
      : '<!doctype html>';
    await page.goto(serve('text/html; charset=utf-8', `${standards}${doc}${APPLY}`), options);
  };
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
    await watch(page, violations);
    await allow(page);
    await use(page);
    expect(violations, 'no violation of the website policy').toEqual([]);
  },
});

export { expect };
