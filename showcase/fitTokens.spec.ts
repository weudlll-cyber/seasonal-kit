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

test('at a large window the scale grows to the ceiling and each text size stops at the next token (v0.58.0)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 950 });
  await page.goto('/?theme=light');
  const sizes = await page.evaluate(() => {
    const px = (value: string): number => {
      const probe = document.createElement('p');
      probe.style.fontSize = value;
      document.body.append(probe);
      const size = Number.parseFloat(getComputedStyle(probe).fontSize);
      probe.remove();
      return size;
    };
    const fitted = (name: string): number => {
      const root = document.createElement('div');
      root.dataset['skFitScale'] = '1.5';
      root.style.setProperty('--fit', '1.5');
      const child = document.createElement('p');
      child.style.fontSize = `var(--sk-fit-font-size-${name})`;
      root.append(child);
      document.body.append(root);
      const size = Number.parseFloat(getComputedStyle(child).fontSize);
      root.remove();
      return size;
    };
    return {
      ceiling: Number.parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--sk-fit-ceiling'),
      ),
      small: fitted('small'),
      body: fitted('body'),
      lead: fitted('lead'),
      title: fitted('title'),
      bodyToken: px('var(--sk-font-size-body)'),
      leadToken: px('var(--sk-font-size-lead)'),
      titleToken: px('var(--sk-font-size-title)'),
    };
  });
  expect(sizes.ceiling).toBe(1.5);
  // 0.875 rem × 1.5 would be 21 px: it stops at the body token.
  expect(sizes.small).toBeCloseTo(sizes.bodyToken, 1);
  expect(sizes.body).toBeCloseTo(Math.min(sizes.bodyToken * 1.5, sizes.leadToken), 1);
  expect(sizes.lead).toBeCloseTo(Math.min(sizes.leadToken * 1.5, sizes.titleToken), 1);
  expect(sizes.title).toBeCloseTo(sizes.titleToken * 1.5, 1);
});
