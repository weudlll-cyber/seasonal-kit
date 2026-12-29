/**
 * @file   showcase/fitGrowth.spec.ts
 * @brief  A fitted card that is fitted again as its content grows never settles over its box (K286, KF-11).
 *
 * Responsibility: Seasonal Cases' start card was fitted again as players joined (its facts line "N picked" changes,
 *                 and the box beside the board grows with the first joins) and was left over its box (7 px at 1280 x 630,
 *                 DPR 1.5), at a scale that a fresh fitting rejected; the same state fitted again by `sk-refit` stayed
 *                 over. The case is rebuilt on `?screen=growth` (./GrowthScreen.tsx): the kit's start card in a column
 *                 of a given height, the same root fitted again after each change, and a `transition` on the sizes that
 *                 follow the scale, as a game's own CSS has it. Every fitting read the screen at the size of the
 *                 scale before it (the transition had not run), so it settled on a scale whose content, once the
 *                 transition ended, was over (up to 196 px). The fitting now runs with transitions off (`data-sk-fitting`).
 *                 After each fitting, and after the transitions have run, the card must not be over its box, and a second
 *                 fitting of the same state must give the same scale.
 * Depends on: @playwright/test, ./screens
 * Source:     new in the kit (v0.68.0, kit fault KF-11).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test.use({ deviceScaleFactor: 1.5 });

interface Seen {
  scale: string | null;
  over: number;
}

const read = async (page: import('@playwright/test').Page): Promise<Seen> => {
  // The transitions of the card's sizes, if any run, are waited for: what the person sees is the state after them.
  await page.evaluate(() =>
    // A transition the next fitting cancels ends in an error, which is no news here.
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))),
  );
  return page.evaluate(() => {
    const card = document.querySelector('.sk-start-card') as HTMLElement;
    return {
      scale: card.dataset['skFitScale'] ?? null,
      over: card.scrollHeight - card.clientHeight,
    };
  });
};

test('the card, fitted again as players join, is never over its box and settles the same', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 630 });
  const faults: string[] = [];
  // Heights at which the scale stands above 1 (the reading of a growing screen) and at fractions of a pixel.
  for (const height of [437, 452.9]) {
    await page.goto('/?screen=growth&theme=light');
    for (let joined = 0; joined <= 8; joined += 1) {
      await page.evaluate(
        ([n, h]) => {
          const top = document.getElementById('growth-top');
          // An empty board is a lower box, the joins make it the height of the column (as beside Cases' board).
          top?.style.setProperty('--growth-height', `${String(n === 0 ? 258.3 : h)}px`);
          window.dispatchEvent(new CustomEvent('sk-growth', { detail: n }));
        },
        [joined, height] as const,
      );
      await settled(page);
      const first = await read(page);
      await page.evaluate(() => {
        document.dispatchEvent(new Event('sk-refit'));
      });
      await settled(page);
      const again = await read(page);
      if (first.over > 0.5 || again.over > 0.5 || first.scale !== again.scale)
        faults.push(
          `${String(height)} px, ${String(joined)} joined: ${JSON.stringify([first, again])}`,
        );
    }
  }
  expect(faults).toEqual([]);
});
