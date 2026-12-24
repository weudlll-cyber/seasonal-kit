/**
 * @file   showcase/scroll-box-fade.spec.ts
 * @brief  What comes into the "More below" strip fades out, in a real browser (v0.67.4, K239).
 *
 * Responsibility: on ./ScrollScreen's long list (twelve rows of 24 px in a box of 120 px, the strip of 22 px): the
 *                 rows above the strip's margin are whole, the one that is part in is partly faded, the ones past it
 *                 are clear, and a box with nothing below, a box with the sign cut off, the viewer's pinned copy
 *                 and the page itself are left as they were.
 *                 A faded control stays reachable by the keyboard and in the accessibility tree (only opacity moves),
 *                 and a browser without scroll-driven animations (Firefox 157) leaves every row whole.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.4).
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, screen = 'scroll-box'): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

// Whether this browser has scroll-driven animations: Firefox 157 has not, Chromium and WebKit have. Where it has not, the
// rule is not applied (@supports) and every row stays whole, as before v0.67.4.
const drives = (page: Page): Promise<boolean> =>
  page.evaluate(() => CSS.supports('animation-timeline', 'view()'));

// Each row's opacity as the browser computes it, from the first.
const opacities = (box: Locator): Promise<number[]> =>
  box.evaluate((el) =>
    [...el.querySelectorAll('p')].map((row) => Number.parseFloat(getComputedStyle(row).opacity)),
  );

test('a row whole above the strip is clear, the one half in is faded, the rest are gone (K239)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const seen = await opacities(page.locator('#long'));
  // The port ends 34 px above the box's foot (the strip's 22 and a margin of 12): rows 1 to 3 (0 to 72 px) are in,
  // row 4 (72 to 96) is 14 px in, rows 5 on have not come in.
  expect(seen.slice(0, 3)).toEqual([1, 1, 1]);
  expect(seen[3]).toBeGreaterThan(0);
  expect(seen[3]).toBeLessThan(0.7);
  expect(seen.slice(4)).toEqual(Array.from({ length: 8 }, () => 0));
});

test('a row fades as it comes in with the scroll and is whole when it is in', async ({ page }) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = 40;
  });
  // The scroll moves the animation, not a script: poll until the browser has drawn it.
  await expect.poll(async () => (await opacities(box))[3]).toBe(1);
  const seen = await opacities(box);
  // At 40 px of scroll row 5 (56 to 80) is in, row 6 (80 to 104) is 6 px in and hardly seen, row 7 is not in.
  expect(seen[4]).toBe(1);
  expect(seen[5]).toBeLessThan(0.01);
});

test('where nothing lies below, nothing fades', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(box).toHaveAttribute('data-sk-more', 'false');
  expect(await opacities(box)).toEqual(Array.from({ length: 12 }, () => 1));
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
  const names = await page.locator('#list').evaluate((box) => {
    const name = (selector: string): string =>
      getComputedStyle(box.querySelector(selector) as Element).animationName;
    return [name('ol'), name('ol > li')];
  });
  expect(names).toEqual(['none', 'sk-sign-enter']);
});

test('an item of text with inline things fades as one, text and all (v0.67.5, K243)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  // Past the strip: a list item of text with a bold name in it, one that holds a block as well, and (the lobby's)
  // one with a title and a button.
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.insertAdjacentHTML(
      'beforeend',
      '<ul><li id="mixed">Bot Anna: <strong>(18, 11)</strong> way off <em>so</em></li>' +
        '<li id="wrapped"><p>a block</p><strong>and a name</strong></li>' +
        '<li id="lobby"><span>A long title</span> <button>Open</button></li></ul>',
    );
  });
  // The scroll timeline is read on the next frame: wait until the item has gone.
  await expect
    .poll(() =>
      box.evaluate((el) => getComputedStyle(el.querySelector('#mixed') as Element).opacity),
    )
    .toBe('0');
  const seen = await box.evaluate((el) => {
    const read = (selector: string): string[] => {
      const style = getComputedStyle(el.querySelector(selector) as Element);
      return [style.animationName, style.opacity];
    };
    return {
      item: read('#mixed'),
      bold: read('#mixed strong'),
      inline: read('#mixed em'),
      lobby: read('#lobby'),
      title: read('#lobby span'),
      button: read('#lobby button'),
      wrapper: read('#wrapped'),
      block: read('#wrapped p'),
      name: read('#wrapped strong'),
    };
  });
  // The item fades whole, so its own text goes with it; what is in it does not fade a second time.
  expect(seen.item).toEqual(['sk-sign-enter', '0']);
  expect(seen.bold[0]).toBe('none');
  expect(seen.inline[0]).toBe('none');
  // An item with a control is not dimmed whole for it: the title and the button fade each by themselves.
  expect(seen.lobby[0]).toBe('none');
  expect(seen.title).toEqual(['sk-sign-enter', '0']);
  expect(seen.button).toEqual(['sk-sign-enter', '0']);
  // An item that holds a block is no line: its blocks and its name fade each by themselves.
  expect(seen.wrapper[0]).toBe('none');
  expect(seen.block).toEqual(['sk-sign-enter', '0']);
  expect(seen.name).toEqual(['sk-sign-enter', '0']);
});

test('a row cut by the viewer’s pinned copy at the foot is faded out, not left half (v0.67.5, K245)', async ({
  page,
}) => {
  await open(page, 'own-pin');
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#ranks');
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  // The copy tells the box what it covers.
  await expect(box).toHaveCSS('--sk-own-pin-room', /^\d+(\.\d+)?px$/);
  // Each row against the copy's top edge: whole above it and clear, cut by it and gone.
  const read = (): Promise<{ cut: number[]; clear: number[] }> =>
    box.evaluate((el) => {
      const edge = (el.querySelector('[data-sk-own-pin]') as Element).getBoundingClientRect().top;
      const rows = [...el.querySelectorAll('li:not([data-sk-own-pin])')].map((row) => ({
        rect: row.getBoundingClientRect(),
        opacity: Number.parseFloat(getComputedStyle(row).opacity),
      }));
      return {
        cut: rows.filter((r) => r.rect.top < edge && r.rect.bottom > edge).map((r) => r.opacity),
        clear: rows
          .filter((r) => r.rect.bottom <= edge - 12 && r.rect.top >= 0)
          .map((r) => r.opacity),
      };
    });
  await expect.poll(async () => Math.max(...(await read()).cut, 0)).toBeLessThan(0.15);
  const seen = await read();
  expect(seen.cut.length).toBeGreaterThan(0);
  expect(seen.clear.length).toBeGreaterThan(0);
  expect(seen.clear.every((opacity) => opacity === 1)).toBe(true);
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
  expect(await opacities(box)).toEqual(Array.from({ length: 12 }, () => 1));
});
