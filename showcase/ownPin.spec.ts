/**
 * @file   showcase/ownPin.spec.ts
 * @brief  The viewer's pinned row in a real browser (BACKLOG 157).
 *
 * Responsibility: on ./OwnPinScreen: the copy shows while the viewer's row is out of sight and not while it
 *                 shows, never both; in a scroll box around it too, and against a game's rule for its rows.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('the copy stands only while the viewer’s row is out of sight', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const list = page.locator('#list');
  // The box around the lists says nothing about the copy (v0.65.2): it shows though that box has no answer.
  const read = () =>
    list.evaluate((box) => {
      const view = box.getBoundingClientRect();
      const own = box.querySelector('li[data-sk-own]')?.getBoundingClientRect();
      const copy = box.querySelector('[data-sk-own-pin]')?.getBoundingClientRect();
      return {
        seen: box.getAttribute('data-sk-own-seen'),
        copy: (copy?.height ?? 0) > 0,
        row: (own?.top ?? 0) >= view.top - 1 && (own?.bottom ?? 0) <= view.bottom + 1,
      };
    });
  const at = async (row: number) => {
    await list.evaluate((box, i) => {
      const rows = box.querySelectorAll('li');
      box.scrollTop = (rows[i] as HTMLElement).offsetTop - (rows[0] as HTMLElement).offsetTop;
    }, row);
    await page.waitForTimeout(300);
    return read();
  };
  for (const [row, seen] of [
    [0, false],
    [10, true],
    [20, false],
    [0, false],
  ] as const) {
    const now = await at(row);
    expect([now.seen, now.copy]).toEqual([String(seen), !seen]);
    expect(now.copy && now.row).toBe(false);
  }
});

test('a game’s rule for its rows does not move the copy out of its place', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await page.addStyleTag({
    content: '.ranks li { position: relative; z-index: 1; background: rgba(0, 0, 0, 0.1); }',
  });
  await settled(page);
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  // Opaque: a see-through copy would let the row under it read through.
  await expect(copy).toHaveCSS('background-color', /^rgb\(/);
  // The copy stands at the list's foot, its own strip aside.
  const gap = await copy.evaluate((pin) => {
    const box = pin.parentElement as HTMLElement;
    return box.getBoundingClientRect().bottom - pin.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(-1);
  expect(gap).toBeLessThan(40);
});

test('a table’s copy, a row of it, stands below the pinned head (v0.66.2)', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const box = page.locator('#table');
  const copy = box.locator('[data-sk-own-pin]');
  await expect(copy).toBeVisible();
  await box.evaluate((el) => (el.scrollTop = 200));
  const under = await box.evaluate((el) => {
    const head = el.querySelector('thead')?.getBoundingClientRect();
    const pin = el.querySelector('[data-sk-own-pin]')?.getBoundingClientRect();
    return (pin?.top ?? 0) - (head?.bottom ?? 0);
  });
  expect(Math.abs(under)).toBeLessThanOrEqual(1);
  // The row in its place: the copy goes.
  await box.evaluate((el) => {
    const own = el.querySelector<HTMLElement>('tr[data-sk-own]') as HTMLElement;
    el.scrollTop = own.offsetTop - 60;
  });
  await expect(copy).toBeHidden();
});

test.describe('at a display scale of 1.5 (v0.66.3)', () => {
  test.use({ viewport: { width: 1279, height: 663 }, deviceScaleFactor: 1.5 });

  test('the copy covers a pixel past its edge toward the rows, so no row shows under it', async ({
    page,
  }) => {
    await page.goto('/?theme=light&screen=own-pin');
    await settled(page);
    const copy = page.locator('#ranks > [data-sk-own-pin]');
    await expect(copy).toBeVisible();
    // The bottom copy covers upward by a pixel of the ground's colour, and a top one downward.
    await expect(copy).toHaveCSS('box-shadow', /0px -1px 0px 0px/);
    const top = page.locator('#table [data-sk-own-pin]');
    await page.locator('#table').evaluate((el) => (el.scrollTop = 200));
    await expect(top).toHaveCSS('box-shadow', /0px 1px 0px 0px/);
  });
});
