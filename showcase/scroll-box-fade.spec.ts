/**
 * @file   showcase/scroll-box-fade.spec.ts
 * @brief  What comes into the "More below" strip fades out, in a real browser (v0.67.4, K239; text by lines, K246).
 *
 * Responsibility: on ./ScrollScreen's long list (twelve rows of 24 px in a box of 120 px, the strip of 22 px): text is
 *                 cut by a mask line by line (it is clear above the port's edge 34 px above the foot, gone under it),
 *                 and a control fades whole by its opacity. A box with nothing below, the viewer's pinned copy and a
 *                 thing that holds others are left as they were. A faded control stays reachable by the keyboard and in
 *                 the accessibility tree (only opacity moves), and a browser without scroll-driven animations
 *                 (Firefox 157) leaves every row whole. The items with inline things, controls, tall items and the
 *                 copy's cover are in ./scroll-box-cut.spec.ts.
 * Depends on:     @playwright/test, ./fadeLook
 * Source:         new in the kit (v0.67.4).
 */
import { expect, test } from './csp.js';
import { drives, GONE, looks, open, portEdge } from './fadeLook.js';

test('a row whole above the port is clear, the one it cuts is cut there, the rest are gone (K239, K246)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  const seen = await looks(box, 'p');
  const edge = await portEdge(box);
  // The port ends 34 px above the box's foot (the strip's 22 and a margin of 12): rows 1 to 3 (0 to 72 px) are in,
  // row 4 (72 to 96) is cut where the port ends, 14 px down, and from row 5 on nothing is clear.
  expect(seen.slice(0, 3).map((row) => row.cut)).toEqual([24, 24, 24]);
  expect(seen[3]?.at).toBeCloseTo(edge, 0);
  expect(seen[4]?.cut).toBeLessThan(0);
  expect(seen.slice(5).every((row) => row.cut <= GONE)).toBe(true);
});

test('a line is cut by the scroll, a pixel for a pixel, and is whole when it is in', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = 40;
  });
  // The scroll moves the animation, not a script: poll until the browser has drawn it.
  await expect.poll(async () => (await looks(box, 'p'))[3]?.cut).toBe(24);
  const seen = await looks(box, 'p');
  const edge = await portEdge(box);
  // At 40 px of scroll row 5 (56 to 80) is in, row 6 (80 to 104) is cut where the port ends, row 7 is not in.
  expect(seen[4]?.cut).toBe(24);
  expect(seen[5]?.at).toBeCloseTo(edge, 0);
  expect(seen[6]?.cut).toBeLessThan(0);
});

test('where nothing lies below, nothing is cut', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(box).toHaveAttribute('data-sk-more', 'false');
  const seen = await looks(box, 'p');
  expect(seen.every((row) => row.cut === row.height && row.name === 'none')).toBe(true);
});

test('the viewer’s pinned copy is left out, and so is a thing that holds others', async ({
  page,
}) => {
  await open(page, 'own-pin');
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  await expect(copy).toHaveCSS('animation-name', 'none');
  // #list: a list that holds rows is no leaf, a row with only its text is.
  const list = page.locator('#list');
  expect((await looks(list, 'ol')).map((one) => one.name)).toEqual(['none']);
  expect((await looks(list, 'ol > li'))[0]?.name).toBe('sk-sign-cut');
});

test('a control that has faded is still reached by the keyboard and read out by a screen reader', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  // A button past the strip's margin: faded to nothing, yet in the page as any other.
  await box.evaluate((el) => {
    const button = document.createElement('button');
    button.id = 'faded-button';
    button.textContent = 'Open the table';
    el.append(button);
  });
  const button = page.locator('#faded-button');
  await expect(button).toHaveCSS('opacity', '0');
  await expect(button).toHaveCSS('visibility', 'visible');
  await expect(button).toHaveCSS('display', 'inline-block');
  // The accessibility tree still holds it, by role and name.
  await expect(page.getByRole('button', { name: 'Open the table' })).toHaveCount(1);
  // Tab on from the page's start until the button has it, as a keyboard user would.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (
    let i = 0;
    i < 12 && !(await button.evaluate((el) => el === document.activeElement));
    i += 1
  ) {
    await page.keyboard.press('Tab');
  }
  await expect(button).toBeFocused();
  // Focus scrolls it in, so it is whole when it is used.
  await expect.poll(async () => button.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('where the browser has no scroll-driven animations every row stays whole and in reach', async ({
  page,
}) => {
  await open(page);
  test.skip(await drives(page), 'this browser fades');
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-more', 'true');
  const seen = await looks(box, 'p');
  expect(seen.every((row) => row.cut === row.height && row.opacity === 1)).toBe(true);
});
