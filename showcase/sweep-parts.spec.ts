/**
 * @file   showcase/sweep-parts.spec.ts
 * @brief  The kit's own sweep, called once per screen, as a game whose screens carry state from
 *         one to the next calls it (v0.56.0, SC-N35): the run `pnpm sweep` and the kit's
 *         .github/workflows/sweep.yml walk in three parts.
 *
 * Responsibility: one test, so one worker walks the screens in one order (the parts count the
 *                 units over the process's `sweep` calls, src/testing/sweepShard.ts). Each call
 *                 walks one screen of ./sweep/main.tsx at a phone and a desktop size, in light,
 *                 with axe; it finds nothing. Unparted (the showcase job), every screen is
 *                 walked. Where SK_SWEEP_WALKED names a file, the screens this part walked are
 *                 written into it, one a line: the kit's sweep workflow checks from them that the
 *                 parts together walked every screen exactly once.
 * Depends on:     @playwright/test, @axe-core/playwright, ../src/testing
 * Source:         new in the kit (the template's proof on GitHub, v0.56.0).
 */
import { writeFileSync } from 'node:fs';

import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { axeFinder, sweep } from '../src/testing/index.js';

import { expect, test } from './csp.js';

// The screens, one `sweep` call each: more of them than parts, so every part has some. The kit's
// sweep workflow names the same list (tests/sweep-template.test.ts keeps them equal).
const PARTED_SCREENS = ['header', 'bar', 'header&name=Demo', 'list', 'header&name=DemoLong'];

test('the sweep called once per screen walks each screen in exactly one part', async ({ page }) => {
  test.setTimeout(300_000);
  const walked: string[] = [];
  const parted = process.env['SK_SWEEP_SHARD'] ?? '';
  for (const name of PARTED_SCREENS) {
    const seen = await sweep(
      page,
      [
        {
          name,
          open: async (on: Page) => {
            if (!walked.includes(name)) walked.push(name);
            await on.goto(`/sweep/?screen=${name}`);
            await on.locator('#root > *').first().waitFor();
          },
        },
      ],
      {
        axe: axeFinder(AxeBuilder),
        sizes: [
          { width: 1280, height: 720 },
          { width: 390, height: 844 },
        ],
        fonts: [16],
        themes: ['light'],
      },
    );
    // Two looks where this part holds the screen, none where another part does.
    expect(seen).toBe(walked.includes(name) ? 2 : 0);
  }
  if (parted === '') expect(walked).toEqual(PARTED_SCREENS);
  const into = process.env['SK_SWEEP_WALKED'];
  if (into !== undefined && into !== '') writeFileSync(into, walked.map((w) => `${w}\n`).join(''));
});
