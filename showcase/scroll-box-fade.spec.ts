/**
 * @file   showcase/scroll-box-fade.spec.ts
 * @brief  What lies under the "More below" strip fades out by a pixel mask, in a real browser (v0.67.6, K247).
 *
 * Responsibility: on ./ScrollScreen's long list (twelve rows of 24 px in a box of 120 px, the strip of 22 px),
 *                 read from the pictures: what is above the strip is clear, only what lies under it fades, and
 *                 a tall item keeps its top clear (it does not vanish whole, as the opacity fades of v0.67.4
 *                 and v0.67.5 did). The cells of one item fade alike, a list's outside marker is drawn, and a
 *                 box with nothing below, the viewer's pinned copy and a box with the sign cut off are left
 *                 whole. A masked control stays reachable by the keyboard and in the accessibility tree, and a
 *                 browser without scroll-driven animations shows every row whole.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit (v0.67.4; reworked in v0.67.6).
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page, screen = 'scroll-box'): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(`/?theme=light&screen=${screen}`);
  await settled(page);
}

// Whether this browser has scroll-driven animations and `entry-crossing` ranges (the rule's @supports): Firefox 157
// has not the first. Where it has not, nothing is masked and every row stays whole.
const drives = (page: Page): Promise<boolean> =>
  page.evaluate(
    () =>
      CSS.supports('animation-timeline', 'view()') &&
      CSS.supports('animation-range', 'entry-crossing 0% entry-crossing 100%'),
  );

// Paints what is in the box black (a script sets it: a style attribute would break the page's policy), so
// the picture's brightness says how much of it is seen.
async function black(box: Locator, selector = '*'): Promise<void> {
  await box.evaluate((el, q) => {
    for (const part of el.querySelectorAll<HTMLElement>(q)) {
      part.style.background = '#000';
      part.style.color = '#000';
    }
  }, selector);
}

// The brightness (0 black, 255 white) down one column of a picture of the box, from its top to its foot, at `x`.
async function column(page: Page, box: Locator, x: number): Promise<number[]> {
  const shot = (await box.screenshot({ animations: 'allow' })).toString('base64');
  // Decoded in a page of its own: the showcase page's policy has no say over a data picture there.
  const reader = await page.context().newPage();
  try {
    return await reader.evaluate(
      async ({ data, at }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
        ctx.drawImage(image, 0, 0);
        const scale = image.width / 300;
        const out: number[] = [];
        for (let y = 0; y < image.height; y += scale) {
          const px = ctx.getImageData(Math.round(at * scale), Math.round(y), 1, 1).data;
          out.push(((px[0] ?? 0) + (px[1] ?? 0) + (px[2] ?? 0)) / 3);
        }
        return out;
      },
      { data: shot, at: x },
    );
  } finally {
    await reader.close();
  }
}

// The box is 120 px high with the strip in its last 22: rows at the top are clear, and the foot is gone.
const CLEAR = 30;
const GONE = 225;

test('what is above the strip is clear, what lies under it fades out to nothing at the foot (K247)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await black(box, 'p');
  const seen = await column(page, box, 250);
  // Down to the strip's top (98 px) every pixel is black, whatever row it is in; at the foot it is gone.
  expect(Math.max(...seen.slice(0, 96))).toBeLessThan(CLEAR);
  expect(seen[119]).toBeGreaterThan(GONE);
  // In the strip it runs from black to nothing, and never goes back.
  const strip = seen.slice(96, 120);
  expect(strip.every((value, i) => i === 0 || value >= (strip[i - 1] ?? 0) - 2)).toBe(true);
  expect(strip.some((value) => value > CLEAR && value < GONE)).toBe(true);
});

test('a tall item keeps its top clear, and only the part under the strip fades (K247)', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  // An item of 400 px at the end, brought to stand 30 px below the box's top: all but its first 90 px lie past the foot.
  await box.evaluate((el) => {
    el.insertAdjacentHTML('beforeend', '<div id="tall">A tall item</div>');
    const tall = el.querySelector<HTMLElement>('#tall') as HTMLElement;
    tall.style.height = '400px';
    tall.style.background = '#000';
    el.scrollTop += tall.getBoundingClientRect().top - el.getBoundingClientRect().top - 30;
  });
  await expect(page.locator('#tall')).toBeVisible();
  const seen = await column(page, box, 250);
  expect(Math.max(...seen.slice(32, 94))).toBeLessThan(CLEAR);
  expect(seen[119]).toBeGreaterThan(GONE);
});

test('the cells of one item fade alike, whatever their own heights (K247)', async ({ page }) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await box.evaluate((el) => {
    el.insertAdjacentHTML(
      'beforeend',
      '<div id="pair"><span id="a">A</span><span id="b">B</span></div>',
    );
    const set = (selector: string, css: Record<string, string>): void => {
      Object.assign((el.querySelector(selector) as HTMLElement).style, css);
    };
    set('#pair', { display: 'flex', alignItems: 'stretch', height: '60px' });
    set('#a', { width: '100px', background: '#000' });
    set('#b', { width: '100px', height: '30px', background: '#000', alignSelf: 'flex-start' });
    el.scrollTop += 24 * 12 - 40;
  });
  // Rows 1 to 12 are 288 px; the pair stands 40 px from the top ... its upper 30 px are in both cells, so the two
  // columns agree down to there and where only the first cell goes on.
  const left = await column(page, box, 50);
  const right = await column(page, box, 150);
  for (let y = 44; y < 70; y += 1)
    expect(Math.abs((left[y] ?? 0) - (right[y] ?? 0))).toBeLessThan(8);
});

test('where nothing lies below, nothing fades', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await black(box, 'p');
  await box.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(box).toHaveAttribute('data-sk-more', 'false');
  const seen = await column(page, box, 250);
  expect(Math.max(...seen)).toBeLessThan(CLEAR);
});

test('an outside list marker is drawn, and fades with its item (K247)', async ({ page }) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await box.evaluate((el) => {
    // A list item that is a child of the box itself, as a list's items are where the box is the list.
    el.insertAdjacentHTML('afterbegin', '<li id="marks">&nbsp;</li>');
    const item = el.querySelector<HTMLElement>('#marks') as HTMLElement;
    Object.assign(item.style, { margin: '0 0 0 30px', color: '#000', height: '24px' });
    item.style.listStyleType = 'disc';
  });
  // The item holds only a space: what is black in its row is the marker (left of the item, or inside it in WebKit).
  let darkest = 255;
  for (const x of [10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50]) {
    darkest = Math.min(darkest, ...(await column(page, box, x)).slice(0, 24));
  }
  expect(darkest).toBeLessThan(120);
});

test('the viewer’s pinned copy and a box with the sign cut off are not masked', async ({
  page,
}) => {
  await open(page, 'own-pin');
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  await expect(page.locator('#ranks > [data-sk-own-pin]')).toBeVisible();
  await expect(page.locator('#ranks > [data-sk-own-pin]')).toHaveCSS('mask-image', 'none');
  await expect(page.locator('#ranks > li:not([data-sk-own-pin])').first()).not.toHaveCSS(
    'mask-image',
    'none',
  );
  // The sign cut off by what clips the box (src/scrollMore sets `data-sk-edge`): its items show whole.
  await page.locator('#ranks').evaluate((el) => {
    el.setAttribute('data-sk-edge', 'cut');
  });
  await expect(page.locator('#ranks > li:not([data-sk-own-pin])').first()).toHaveCSS(
    'mask-image',
    'none',
  );
});

test('a masked control is still reached by the keyboard and read out by a screen reader', async ({
  page,
}) => {
  await open(page);
  test.skip(!(await drives(page)), 'no scroll-driven animations in this browser');
  const box = page.locator('#long');
  await box.evaluate((el) => {
    const button = document.createElement('button');
    button.id = 'masked-button';
    button.textContent = 'Open the table';
    // In the middle of the rows: one at the very end has no room to stand above the strip.
    el.insertBefore(button, el.children[9] ?? null);
  });
  const button = page.locator('#masked-button');
  await expect(button).toHaveCSS('visibility', 'visible');
  await expect(page.getByRole('button', { name: 'Open the table' })).toHaveCount(1);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (
    let i = 0;
    i < 12 && !(await button.evaluate((el) => el === document.activeElement));
    i += 1
  ) {
    await page.keyboard.press('Tab');
  }
  await expect(button).toBeFocused();
  // Focus scrolls it in above the strip (the box's scroll padding), so it is whole when it is used.
  const room = await box.evaluate(
    (el, target) => {
      const foot = el.getBoundingClientRect().bottom;
      return foot - (target as HTMLElement).getBoundingClientRect().bottom;
    },
    await button.elementHandle(),
  );
  expect(room).toBeGreaterThanOrEqual(21);
});

test('where the browser has no scroll-driven animations every row stays whole and in reach', async ({
  page,
}) => {
  await open(page);
  test.skip(await drives(page), 'this browser fades');
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-more', 'true');
  await expect(box.locator('p').first()).toHaveCSS('mask-image', 'none');
  await black(box, 'p');
  expect(Math.max(...(await column(page, box, 250)).slice(0, 110))).toBeLessThan(CLEAR);
});
