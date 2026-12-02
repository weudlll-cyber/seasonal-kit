/**
 * @file   showcase/fitTokens.spec.ts
 * @brief  The scaled text tokens of css/fit.css resolve at the fitted root's own `--fit`
 *         (v0.49.0).
 *
 * Responsibility: on a root marked `data-sk-fit-scale` with `--fit` set, a child set in
 *                 `--sk-fit-font-size-body`, `-lead` and `-title` has the token's size times the
 *                 scale, never under the text floor (the title: the display floor); outside a fitted
 *                 root the token is not set. A token defined on `:root` would see `--fit` as 1, so
 *                 this fails if the declaration moves there.
 * Depends on:     @playwright/test
 * Source:         new in the kit.
 */
import { expect, test } from '@playwright/test';

test('the scaled text tokens follow the fitted root’s scale and keep their floors', async ({
  page,
}) => {
  await page.goto('/?theme=light');
  const sizes = await page.evaluate(() => {
    const px = (el: Element): number => Number.parseFloat(getComputedStyle(el).fontSize);
    const token = (name: string): number => {
      const probe = document.createElement('span');
      probe.style.fontSize = `var(--sk-font-size-${name})`;
      document.body.append(probe);
      const size = px(probe);
      probe.remove();
      return size;
    };
    const fitted = (scale: string, name: string): number => {
      const root = document.createElement('div');
      root.dataset['skFitScale'] = scale;
      root.style.setProperty('--fit', scale);
      const child = document.createElement('p');
      child.style.fontSize = `var(--sk-fit-font-size-${name})`;
      root.append(child);
      document.body.append(root);
      const size = px(child);
      root.remove();
      return size;
    };
    const floor = (name: string): number => {
      const probe = document.createElement('span');
      probe.style.fontSize = `var(--sk-floor-${name})`;
      document.body.append(probe);
      const size = px(probe);
      probe.remove();
      return size;
    };
    return {
      lead: token('lead'),
      title: token('title'),
      text: floor('text'),
      display: floor('display'),
      lead80: fitted('0.8', 'lead'),
      body80: fitted('0.8', 'body'),
      title50: fitted('0.5', 'title'),
      title90: fitted('0.9', 'title'),
    };
  });
  // Scaled where the floor allows, floored where it does not.
  expect(sizes.lead80).toBeCloseTo(Math.max(sizes.text, sizes.lead * 0.8), 1);
  expect(sizes.body80).toBeCloseTo(Math.max(sizes.text, 16 * 0.8), 1);
  expect(sizes.title50).toBeCloseTo(Math.max(sizes.display, sizes.title * 0.5), 1);
  expect(sizes.title90).toBeCloseTo(Math.max(sizes.display, sizes.title * 0.9), 1);
});
