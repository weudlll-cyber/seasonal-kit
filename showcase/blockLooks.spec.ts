/**
 * @file   showcase/blockLooks.spec.ts
 * @brief  What a person sees in the blocks of step 3 (K321 to K324), read off the page as it is drawn.
 *
 * Responsibility: faults the owner saw in the pictures that no measure of a box had caught. The held own row of a
 *                 `Ranking` or a `Panel` hides every other row under it and in its gap to the box's edge (the page drawn
 *                 with the other rows seen and with them hidden gives the same picture of the row and its gap); a number
 *                 or a one-word head of the table form is never broken; the cards of one row of prizes stand on one top.
 *                 Each runs on `?screen=blocks`, where every form of the blocks stands in a cell, at a desktop and a phone.
 * Depends on:     @playwright/test, ./csp, ./screens
 * Source:         new in the kit (K334 to K337, the owner's review of the night of 2026-12-30/31).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const SIZES = [
  { name: 'desktop', width: 1280, height: 630 },
  { name: 'phone', width: 390, height: 844 },
] as const;

for (const size of SIZES) {
  test(`the held own row hides the rows under it and its gap at ${size.name}`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/?screen=blocks');
    await settled(page);
    const held = page.locator('.sk-scroll-box [data-sk-own][data-sk-own-held="foot"]');
    const count = await held.count();
    expect(count).toBeGreaterThan(3);
    for (let i = 0; i < count; i += 1) {
      const row = held.nth(i);
      await row.scrollIntoViewIfNeeded();
      const area = await row.evaluate((el) => {
        const own = el.getBoundingClientRect();
        const box = el.closest('.sk-scroll-box')?.getBoundingClientRect();
        return {
          x: own.left,
          y: own.top,
          width: own.width,
          height: (box?.bottom ?? own.bottom) - own.top,
        };
      });
      const seen = await page.screenshot({ clip: area });
      await row.evaluate((el) => {
        const box = el.closest('.sk-scroll-box');
        for (const other of box?.querySelectorAll<HTMLElement>('li, tbody tr') ?? []) {
          if (other !== el) other.style.visibility = 'hidden';
        }
      });
      const alone = await page.screenshot({ clip: area });
      expect(seen.equals(alone), `own row ${String(i)} shows another row under it`).toBe(true);
    }
  });
}

// A cell of one word (a number, a head such as "Points") stands on one line: only a name, which has spaces, wraps.
const SCREENS_OF_TABLE = [
  '/?screen=blocks',
  '/?screen=bench&recording=ranking-table&frame=fitted',
  '/?screen=bench&recording=ranking-table&frame=plain',
] as const;

for (const width of [1280, 390, 320]) {
  for (const url of SCREENS_OF_TABLE) {
    test(`no number or one-word head of the table breaks at ${String(width)} px on ${url}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width > 400 ? 630 : 700 });
      await page.goto(url);
      await settled(page);
      const broken = await page.evaluate(() => {
        const out: string[] = [];
        for (const cell of document.querySelectorAll('.sk-rank-table :is(th, td)')) {
          const text = (cell.textContent ?? '').trim();
          if (text === '' || /\s/u.test(text)) continue;
          const range = document.createRange();
          range.selectNodeContents(cell);
          if (range.getClientRects().length > 1) out.push(text);
        }
        return out;
      });
      expect(broken).toEqual([]);
    });
  }
}

for (const size of SIZES) {
  test(`the viewer's step and winner stand on no ground of the kit's own row at ${size.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/?screen=blocks');
    await settled(page);
    const read = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          '.sk-podium-block :is([data-sk-viewer], [data-sk-own])',
        ),
      ].map((el) => {
        const css = getComputedStyle(el);
        return { name: el.className, position: css.position, ground: css.backgroundColor };
      }),
    );
    expect(read.length).toBeGreaterThan(3);
    for (const one of read) {
      expect(one, 'a podium mark must not take the held own row look').toMatchObject({
        position: 'static',
        ground: 'rgba(0, 0, 0, 0)',
      });
    }
  });

  test(`in the rows form the figure and the name do not touch at ${size.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/?screen=blocks');
    await settled(page);
    const gaps = await page.evaluate(() => {
      const out: number[] = [];
      for (const step of document.querySelectorAll('.sk-podium-step')) {
        const figure = step.querySelector('.sk-podium-figure')?.getBoundingClientRect();
        const name = step.querySelector('.sk-podium-name')?.getBoundingClientRect();
        if (figure === undefined || name === undefined || name.left < figure.right - 1) continue;
        if (Math.abs(name.top - figure.top) > name.height) continue;
        out.push(name.left - figure.right);
      }
      return out;
    });
    expect(gaps.length).toBeGreaterThan(3);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(4);
  });

  test(`the plaques of one row of prizes share a top and what is in them starts at it at ${size.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('/?screen=blocks');
    await settled(page);
    const rows = await page.evaluate(() => {
      // Per plaque, where its first two parts start below its top; the plaques are grouped by the row they stand in.
      const byRow = new Map<string, number[][]>();
      for (const card of document.querySelectorAll('.sk-prizes > li')) {
        const top = card.getBoundingClientRect().top;
        const at = [...card.children].slice(0, 2).map((c) => c.getBoundingClientRect().top - top);
        const key = String(Math.round(top));
        byRow.set(key, [...(byRow.get(key) ?? []), at]);
      }
      return [...byRow.values()].filter((cards) => cards.length > 1);
    });
    expect(rows.length).toBeGreaterThan(0);
    for (const cards of rows) {
      const first = cards[0] ?? [];
      for (const card of cards) {
        card.forEach((offset, i) => {
          expect(offset, 'a plaque is laid out from its top').toBeCloseTo(first[i] ?? offset, 0);
        });
      }
    }
  });
}

test('a row that moved up has a mark a viewer can read: a triangle and, with the label, words', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?screen=blocks');
  await settled(page);
  const read = await page.evaluate(() => {
    const place = document.querySelector('[data-sk-moved] > .sk-rank-place') as HTMLElement;
    const mark = getComputedStyle(place, '::before');
    return {
      content: mark.content,
      triangle: parseFloat(mark.borderBottomWidth),
      colour: mark.borderBottomColor,
      words: place.querySelector('.sk-visually-hidden')?.textContent ?? '',
      barAtEnd: getComputedStyle(place.parentElement as HTMLElement).borderInlineEndWidth,
    };
  });
  expect(read.content).not.toBe('none');
  expect(read.triangle).toBeGreaterThan(5);
  expect(read.words).toBe('Moved up');
  expect(read.barAtEnd).toBe('0px');
});
