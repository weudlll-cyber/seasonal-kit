/**
 * @file   showcase/probeRows.spec.ts
 * @brief  The probe on list boxes that hide rows, at the owner's windows (v0.64.0).
 *
 * Responsibility: on ./WholeRowsScreen, where the "More below" strip and the whole-row cut hide
 *                 rows, the probe reports no cut text and no row seen twice: it clips where the
 *                 browser does, at a box's padding box.
 * Depends on:     @playwright/test, ../src/testing/probe, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

import { probe } from '../src/testing/probe.js';
import { settled } from './screens.js';

// The owner's windows (K181).
const OWNERS = [
  { width: 1280, height: 630, scrolls: true },
  { width: 1279, height: 663, scrolls: true },
  // On the phone size every box of this screen holds its rows: nothing to wait for.
  { width: 390, height: 844, scrolls: false },
] as const;

for (const size of OWNERS) {
  test(`no cut row and no twin at ${String(size.width)} x ${String(size.height)}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.goto('/?theme=light&screen=whole-rows&whole=1');
    await settled(page);
    // The helper writes its cut in a frame after the boxes are laid out.
    const scrolling = page.locator('[data-sk-scrolls="true"]');
    if (size.scrolls) await expect(scrolling.first()).toBeVisible();
    const found = await probe(page);
    expect(found.cut).toEqual([]);
    expect(found.twinRows).toEqual([]);
  });
}
