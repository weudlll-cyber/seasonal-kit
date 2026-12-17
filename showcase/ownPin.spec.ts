/**
 * @file   showcase/ownPin.spec.ts
 * @brief  The viewer's pinned row in a real browser (BACKLOG 157).
 *
 * Responsibility: on ./OwnPinScreen: the copy shows while the viewer's row is out of sight and not while it
 *                 shows, never both.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

test('the copy stands only while the viewer’s row is out of sight', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const list = page.locator('#list');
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
