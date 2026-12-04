/**
 * @file   showcase/resultPanel.spec.ts
 * @brief  K138 covers a panel result too: its first three placings are whole before it scrolls
 *         (v0.52.1, owner decision 2026-12-03 "every game").
 *
 * Responsibility: on ./BoxedResults' `panel-free` screen (a `ResultFrame` with `panel`, rows of two
 *                 lines) at every sweep size and at 16 px and 32 px, the sweep's own check
 *                 (`floorLines`, `first: true`, which runs `panelCut` for a panel) finds nothing: a
 *                 panel keeps its content's height, so no box of its own cuts the first three
 *                 rows; axe finds nothing. On `panel-bounded` (a game that holds the panel at 16 rem)
 *                 the same check finds the rows the game's bound cuts at 32 px, so the check is not
 *                 a check that cannot fail. A game's own floor above 3 (Bingo: 7) is the game's
 *                 `floors` entry and stays valid.
 * Depends on:     @playwright/test, @axe-core/playwright, ./BoxedResults.tsx
 * Source:         new in the kit.
 */
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { SWEEP_SIZES } from '../src/testing/screens.js';
import { floorLines } from '../src/testing/sweepFloors.js';
import { settled } from './screens.js';

const floor = {
  selector: '.sk-result-places li',
  least: 3,
  first: true,
  decision: 'K138',
  fonts: [16, 32],
};

for (const size of SWEEP_SIZES) {
  for (const font of [16, 32]) {
    test(`a panel shows its first three placings wholly: ${String(size.width)}x${String(size.height)} at ${String(font)} px`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await page.goto('/?theme=light&screen=panel-free');
      await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
      await settled(page);
      expect(await floorLines(page, [floor], { size, font })).toEqual([]);
      const found = await new AxeBuilder({ page }).analyze();
      expect(found.violations).toEqual([]);
    });
  }
}

test('a game that holds the panel at 16 rem has its first placings cut at 32 px, and the check says so', async ({
  page,
}) => {
  const size = { width: 390, height: 844 };
  await page.setViewportSize(size);
  await page.goto('/?theme=light&screen=panel-bounded');
  await page.addStyleTag({ content: 'html { font-size: 32px; }' });
  await settled(page);
  const lines = await floorLines(page, [floor], { size, font: 32 });
  expect(lines[0]).toMatch(/the panel cuts \d of its first three placings/);
});
