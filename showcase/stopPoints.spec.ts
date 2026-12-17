/**
 * @file   showcase/stopPoints.spec.ts
 * @brief  Where the kit's parts stop shrinking (v0.63.0, BACKLOG 165; docs/HANDBOOK.md "Where a part
 *         stops shrinking or growing").
 *
 * Responsibility: each part is squeezed by hand, as a game's layout or a phone's keyboard would, and
 *                 keeps its least: a box that scrolls one row above its strip, the glossy ball 24 px,
 *                 the open chat of a tall phone its head and one line, the closed chat bar's newest
 *                 line some of its words.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, width: number, height: number, screen = 'plain'): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

test('a box that scrolls keeps one row and its strip, though its layout leaves it nothing', async ({
  page,
}) => {
  await open(page, 1280, 720);
  const box = page.locator('.sk-scroll-box[data-sk-scrolls="true"]').first();
  // As a game's flex layout does it, from its own stylesheet.
  await page.addStyleTag({ content: '.sk-scroll-box { min-height: 0; flex: none; }' });
  await box.evaluate((el: HTMLElement) => {
    el.style.height = '4px';
  });
  expect((await box.boundingBox())?.height).toBeGreaterThanOrEqual(44);
});

test('a box with a least height of its own keeps it, the kit\x27s does not replace it', async ({
  page,
}) => {
  await open(page, 1280, 720);
  const box = page.locator('.sk-scroll-box[data-sk-scrolls="true"]').first();
  await page.addStyleTag({ content: '.sk-scroll-box { min-height: 120px; flex: none; }' });
  await box.evaluate((el: HTMLElement) => {
    el.style.height = '4px';
  });
  await expect.poll(async () => (await box.boundingBox())?.height).toBeCloseTo(120, 0);
});

test('a box squeezed over one short row settles, without switching its floor on and off', async ({
  page,
}) => {
  await open(page, 1280, 720);
  const box = page.locator('.sk-scroll-box[data-sk-scrolls="true"]').first();
  const changes = await box.evaluate(async (el: HTMLElement) => {
    const row = document.createElement('p');
    row.style.cssText = 'height: 30px; margin: 0';
    el.replaceChildren(row);
    el.style.cssText = 'height: 4px; min-height: 0; flex: none';
    const frames = async (count: number): Promise<void> => {
      for (let i = 0; i < count; i += 1) await new Promise(requestAnimationFrame);
    };
    await frames(10);
    let seen = 0;
    const watch = new MutationObserver((records) => {
      seen += records.filter(
        (r) => (r.target as Element).getAttribute(r.attributeName ?? '') !== r.oldValue,
      ).length;
    });
    watch.observe(el, { attributes: true, attributeOldValue: true });
    await frames(20);
    watch.disconnect();
    return seen;
  });
  expect(changes).toBe(0);
});

test('the glossy ball is never under 24 px', async ({ page }) => {
  await open(page, 1280, 720);
  const ball = page.locator('.sk-ball').first();
  await ball.evaluate((el: HTMLElement) => {
    el.style.setProperty('--sk-ball-size', '10px');
  });
  const at = await ball.boundingBox();
  expect([at?.width, at?.height]).toEqual([24, 24]);
});

test('the open chat of a tall phone keeps its head and one line above a keyboard', async ({
  page,
}) => {
  await open(page, 390, 1400, '');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--sk-visible-height', '80px');
  });
  await page.getByTestId('chat-bar').click();
  const sheet = page.getByRole('dialog', { name: 'Chat' });
  await expect(sheet).toBeVisible();
  // Its head (44 px), the gap (8 px) and a line (24 px).
  expect(await sheet.evaluate((el) => parseFloat(getComputedStyle(el).height))).toBeCloseTo(76, 0);
});

// Audit F4: the least height won over the room, and the sheet's head left the visible area.
for (const visible of [100, 130, 160]) {
  test(`the open chat stays in sight where little is left, ${String(visible)} px`, async ({
    page,
  }) => {
    await open(page, 390, 844, 'names');
    // The area above a keyboard: from the top of the page, so the dock is at its bottom.
    // As a game's root does: the screen is as high as the area above the keyboard.
    await page.addStyleTag({
      content:
        'body { margin: 0; } .sk-header { display: none; } .sk-docked { height: var(--sk-visible-height); }',
    });
    await page.evaluate((px) => {
      document.documentElement.style.setProperty('--sk-visible-height', `${String(px)}px`);
    }, visible);
    await page.getByTestId('chat-bar').click();
    const sheet = page.getByRole('dialog', { name: 'Chat' });
    await expect(sheet).toBeVisible();
    // Its head, with the way to close it, is on the page.
    const at = (await sheet.boundingBox()) ?? { y: -1, height: 0 };
    expect(at.y).toBeGreaterThanOrEqual(0);
    expect(at.y + at.height).toBeLessThanOrEqual(visible);
  });
}

test('the closed chat bar keeps some of its newest line however little room it has', async ({
  page,
}) => {
  await open(page, 390, 844, '');
  const width = await page.getByTestId('chat-bar').evaluate((bar: HTMLElement) => {
    bar.style.width = '120px';
    const other = document.createElement('span');
    other.style.cssText = 'flex: none; width: 110px';
    bar.append(other);
    return bar.querySelector('.sk-chat-bar-newest')?.getBoundingClientRect().width ?? 0;
  });
  // 60 % of the bar, the smaller of that and 6em.
  expect(width).toBeGreaterThanOrEqual(71);
});
