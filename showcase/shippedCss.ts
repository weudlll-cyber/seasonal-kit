/**
 * @file   showcase/shippedCss.ts
 * @brief  The kit's shipped stylesheets on a page of a spec's own.
 *
 * Responsibility: `addShippedCss(page, names)` puts css/<name>.css of each name, in the order given,
 *                 into the page as a style, without the `@import` lines (fit.css's scroll-box): on a
 *                 page with no server they cannot resolve. The button specs used to repeat the loop.
 * Depends on:     @playwright/test, ./shipped
 * Source:         new in the kit (audit 2026-12-26, 05-5).
 */
import type { Page } from '@playwright/test';

import { shipped } from './shipped.js';

export async function addShippedCss(page: Page, names: readonly string[]): Promise<void> {
  for (const name of names) {
    await page.addStyleTag({ content: shipped(`css/${name}.css`).replace(/@import[^;]*;/g, '') });
  }
}
