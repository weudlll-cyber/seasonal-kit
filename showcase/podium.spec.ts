/**
 * @file   showcase/podium.spec.ts
 * @brief  The Podium block (K324) on a real browser: steps where wide, rows where narrow, heights with and without a fit.
 *
 * Responsibility: on the `steps` recording on a plain page (no `--fit`): the first step is in the middle and the highest, the
 *                 second on its left and the third on its right and the lowest (the visual order is not the DOM order), the
 *                 steps stand on one floor; on `tie` the two firsts are as high as one another; on `one` and `two` no empty
 *                 step is drawn; on `narrow` (a 15 rem column) and `rows` the same players are a column of rows; in a fitted
 *                 frame the steps are as high as the fit scales them. On `?screen=blocks` in light and dark axe finds
 *                 nothing serious or critical in the podiums.
 * Depends on:     @playwright/test, ./csp, ./screens
 * Source:         new in the kit (K324).
 */

import { expect, test } from './csp.js';
import { seriousAxe, settled, THEMES } from './screens.js';

const BENCH = '/?screen=bench&recording=';

interface Box {
  readonly left: number;
  readonly top: number;
  readonly bottom: number;
  readonly height: number;
}

// The boxes of the steps' bases, in DOM order.
async function bases(page: import('@playwright/test').Page): Promise<Box[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('.sk-podium-base')].map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, bottom: r.bottom, height: r.height };
    }),
  );
}

// Three bases in DOM order, or the test fails at once.
async function three(page: import('@playwright/test').Page): Promise<[Box, Box, Box]> {
  const boxes = await bases(page);
  const [a, b, c] = [boxes.at(0), boxes.at(1), boxes.at(2)];
  if (a === undefined || b === undefined || c === undefined)
    throw new Error('fewer than three steps');
  return [a, b, c];
}

test('the steps stand second, first, third with the first the highest, on a plain page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}podium-steps&frame=plain`);
  await settled(page);
  const [first, second, third] = await three(page);
  expect(second.left).toBeLessThan(first.left);
  expect(first.left).toBeLessThan(third.left);
  expect(first.height).toBeGreaterThan(second.height);
  expect(second.height).toBeGreaterThan(third.height);
  expect(Math.abs(first.bottom - second.bottom)).toBeLessThanOrEqual(1);
  expect(Math.abs(first.bottom - third.bottom)).toBeLessThanOrEqual(1);
  expect(await page.locator('[data-sk-fit-scale]').count()).toBe(0);
});

test('two that share first are as high as one another, and none is padded', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}podium-tie&frame=plain`);
  await settled(page);
  const [a, b, c] = await three(page);
  expect(Math.abs(a.height - b.height)).toBeLessThanOrEqual(1);
  expect(a.height).toBeGreaterThan(c.height);
  for (const [form, n] of [
    ['one', 1],
    ['two', 2],
  ] as const) {
    await page.goto(`${BENCH}podium-${form}&frame=plain`);
    await settled(page);
    expect(await page.locator('.sk-podium-step').count()).toBe(n);
  }
});

test('a narrow column and the forced rows form are a column of rows', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  for (const form of ['narrow', 'rows']) {
    await page.goto(`${BENCH}podium-${form}&frame=plain`);
    await settled(page);
    const tops = (await bases(page)).map((b) => b.top);
    expect(tops, form).toEqual([...tops].sort((x, y) => x - y));
    expect(new Set(tops.map(Math.round)).size, form).toBe(3);
  }
});

// The season of a placed player shows in the rows form too (K375): the place is a chip in that season's colour with the
// kit's on-season text. The needs table gave Bingo a season per place; at the phone width the steps turn to rows.
test('a season shows in the rows form, at the phone width and forced (K375)', async ({ page }) => {
  for (const [width, form] of [
    [390, 'options'],
    [360, 'options'],
    [1280, 'options-rows'],
  ] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`${BENCH}podium-${form}&frame=plain`);
    await settled(page);
    const read = await page.evaluate(() => {
      const paint = (name: string): string => {
        const probe = document.createElement('i');
        probe.style.background = `var(--sk-color-${name})`;
        document.body.append(probe);
        const value = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return value;
      };
      return [...document.querySelectorAll('.sk-podium-step')].map((step) => {
        const base = getComputedStyle(step.querySelector('.sk-podium-base') as Element);
        return {
          tone: step.getAttribute('data-sk-tone') ?? '',
          ground: base.backgroundColor,
          want: paint(step.getAttribute('data-sk-tone') ?? 'none'),
          ink: base.color,
          inkWant: paint('on-season'),
          rows: getComputedStyle(step).display === 'grid' && base.order === '-1',
        };
      });
    });
    expect(read.length, `${form} ${String(width)}`).toBe(3);
    for (const one of read) {
      expect(one.rows, `${form} ${String(width)} is the rows form`).toBe(true);
      expect(one.ground, `${one.tone} at ${String(width)}`).toBe(one.want);
      expect(one.ink, `${one.tone} text at ${String(width)}`).toBe(one.inkWant);
    }
  }
});

test('in a fitted frame the steps are as high as the fit scales them', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(`${BENCH}podium-steps&frame=fitted`);
  await settled(page);
  const read = await page.evaluate(() => {
    const root = document.querySelector('[data-sk-fit-scale]');
    const base = document.querySelector('.sk-podium-step[data-sk-place="1"] .sk-podium-base');
    return {
      fit: Number.parseFloat(root ? getComputedStyle(root).getPropertyValue('--fit') : ''),
      font: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
      height: base?.getBoundingClientRect().height ?? 0,
    };
  });
  // The first step is 4 rem times `--fit` high: the fit's scale moves it, no window size does.
  expect(Number.isNaN(read.fit)).toBe(false);
  expect(Math.abs(read.height - read.fit * 4 * read.font)).toBeLessThanOrEqual(1.5);
});

for (const theme of THEMES) {
  test(`axe finds nothing serious in the podiums in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 630 });
    await page.goto(`/?screen=blocks&theme=${theme}`);
    await expect(page.getByTestId('blocks-podium')).toBeVisible();
    await settled(page);
    expect(await seriousAxe(page, '[data-testid="blocks-podium"]')).toEqual([]);
  });
}
