/**
 * @file   showcase/probePass.spec.ts
 * @brief  A played match's probe pass on a real browser (v0.63.0): it moves no list and holds the
 *         page in short slices only.
 *
 * Responsibility: on the sweep's list screen with two scrolled boxes, one pass as sk-play runs it
 *                 (../src/testing/playProbe `passSource`) leaves both where they were, fires no
 *                 scroll event and has no slice of 50 ms or more.
 * Depends on:     @playwright/test, ../src/testing/playProbe, the showcase's sweep page
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

import { passSource } from '../src/testing/playProbe.js';

// A played match is measured while it runs (since v0.63.0): the probe scrolls no box, and no slice of
// a pass holds the page for 50 ms.
test('a probe pass moves no list and holds the list page in short slices only', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/sweep/?screen=list');
  await page.locator('#root > *').first().waitFor();
  // Two boxes that scroll, one half way and one at its end, where the strip's flip pulls it back.
  await page.evaluate(async () => {
    const seen = window as unknown as { scrolls: number };
    for (const [id, top] of [
      ['half', 20],
      ['end', 999],
    ] as const) {
      const box = document.createElement('div');
      box.id = id;
      box.dataset['skScrolls'] = 'true';
      box.setAttribute('style', 'height:40px;overflow:auto;border-bottom:8px solid');
      box.innerHTML = '<div>one</div><div>two</div><div>three</div><div>four</div>';
      document.body.append(box);
      box.scrollTop = top;
    }
    // The boxes' rows may still be in the fallback font: its swap changes their height.
    await document.fonts.ready;
    await new Promise((done) => setTimeout(done, 200));
    seen.scrolls = 0;
    document.addEventListener('scroll', () => (seen.scrolls += 1), true);
  });
  const places = (): Promise<number[]> =>
    page.evaluate(() => ['half', 'end'].map((id) => document.getElementById(id)?.scrollTop ?? -1));
  const before = await places();
  const pass: { ms: number } = await page.evaluate(passSource('{}'));
  await page.waitForTimeout(200);
  expect(await places()).toEqual(before);
  expect(await page.evaluate(() => (window as unknown as { scrolls: number }).scrolls)).toBe(0);
  expect(pass.ms).toBeLessThan(50);
});
