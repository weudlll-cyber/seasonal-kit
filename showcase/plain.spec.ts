/**
 * @file   showcase/plain.spec.ts
 * @brief  The glossy ball, the caption, the plain list and the bare panel in a browser, both themes
 *         (v0.55.0, K146 to K149).
 *
 * Responsibility: on ./PlainScreen (`?screen=plain`): the balls are 100, 52 and 36 px at 1280x720 and the
 *                 small one 24 px on a phone, do not move, and carry the dark ink; the caption is
 *                 uppercase, muted and at the text floor; the dense list's rows are 24 px high with
 *                 2 px between them, the normal one's 36 px with 4 px, a name moves down as a
 *                 whole; a list in a ScrollBox scrolls in its box; a bare panel has no
 *                 border, ground, radius or shadow, a framed one still has them; lists in prose
 *                 keep disc, circle and decimal markers in the text's colour, with room, under a
 *                 game's reset of every list, while the plain list has none (v0.56.0).
 * Depends on:     @playwright/test, ./PlainScreen.tsx
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const SIZE = { desktop: { width: 1280, height: 720 }, phone: { width: 390, height: 844 } };

async function open(page: Page, size: keyof typeof SIZE, theme: string): Promise<void> {
  await page.setViewportSize(SIZE[size]);
  await page.goto(`/?theme=${theme}&screen=plain`);
  await settled(page);
}

for (const theme of ['light', 'dark']) {
  test(`balls: 100, 52 and 36 px, still, in the dark ink, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    const sizes = await page.evaluate(() =>
      ['large', 'medium', 'small'].map((size) => {
        const ball = document.querySelector<HTMLElement>(
          `[data-testid='balls-tone'] [data-sk-size='${size}']`,
        );
        if (ball === null) throw new Error(`no ${size} ball`);
        const style = getComputedStyle(ball);
        return {
          width: ball.getBoundingClientRect().width,
          height: ball.getBoundingClientRect().height,
          radius: style.borderTopLeftRadius,
          ink: style.color,
          animation: style.animationName,
          transition: style.transitionDuration,
        };
      }),
    );
    expect(sizes.map((s) => Math.round(s.width))).toEqual([100, 52, 36]);
    for (const s of sizes) {
      expect(s.height).toBe(s.width);
      expect(s.ink).toBe('rgb(20, 23, 28)');
      expect([s.animation, s.transition]).toEqual(['none', '0s']);
    }
  });

  test(`balls: both faces, five tones each, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    for (const face of ['disc', 'tone']) {
      await expect(page.locator(`[data-testid='balls-${face}'] .sk-ball`)).toHaveCount(15);
    }
    // A disc carries its label on white, a tone's ball has no white layer.
    const layers = await page.evaluate(() =>
      ['disc', 'tone'].map(
        (face) =>
          getComputedStyle(
            document.querySelector(`[data-testid='balls-${face}'] .sk-ball`) as Element,
          ).backgroundImage.split('radial-gradient').length,
      ),
    );
    expect(layers[0]).toBeGreaterThan(layers[1] ?? 0);
  });

  test(`caption: uppercase, muted, not under 14 px, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    const caption = await page.evaluate(() => {
      const el = document.querySelector('#caption');
      const probe = document.createElement('span');
      probe.style.color = 'var(--sk-color-text-muted)';
      document.body.append(probe);
      const muted = getComputedStyle(probe).color;
      probe.remove();
      if (el === null) throw new Error('no caption');
      const style = getComputedStyle(el);
      return {
        transform: style.textTransform,
        color: style.color,
        muted,
        size: parseFloat(style.fontSize),
        spacing: style.letterSpacing,
      };
    });
    expect(caption.transform).toBe('uppercase');
    expect(caption.color).toBe(caption.muted);
    expect(caption.size).toBeGreaterThanOrEqual(14);
    expect(parseFloat(caption.spacing)).toBeGreaterThan(0);
  });

  test(`lists: the dense pitch is 24 px rows 2 px apart, the normal 36 and 4, ${theme}`, async ({
    page,
  }) => {
    await open(page, 'desktop', theme);
    const pitch = (id: string) =>
      page.evaluate((list) => {
        const rows = [...document.querySelectorAll(`#${list} > li`)].map((li) =>
          li.getBoundingClientRect(),
        );
        // The first three: the names that stay on one line.
        return {
          heights: rows.slice(0, 3).map((r) => Math.round(r.height)),
          gaps: rows.slice(1, 3).map((r, i) => Math.round(r.top - (rows[i]?.bottom ?? 0))),
        };
      }, id);
    expect(await pitch('dense')).toEqual({ heights: [24, 24, 24], gaps: [2, 2] });
    expect(await pitch('normal')).toEqual({ heights: [36, 36, 36], gaps: [4, 4] });
  });

  test(`lists: no box per row, and a long name moves down whole, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('#dense > li')].map((li) => {
        const style = getComputedStyle(li);
        const name = li.firstElementChild as HTMLElement;
        const range = document.createRange();
        range.selectNodeContents(name);
        return {
          ground: style.backgroundColor,
          shadow: style.boxShadow,
          radius: style.borderTopLeftRadius,
          sides: style.borderLeftWidth + style.borderRightWidth + style.borderBottomWidth,
          hyphens: style.hyphens,
          wrap: style.overflowWrap,
          lines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size,
          wide: name.scrollWidth > name.clientWidth + 1,
        };
      }),
    );
    for (const row of rows) {
      expect(row.ground).toMatch(/rgba\(0, 0, 0, 0\)$/);
      expect([row.shadow, row.radius, row.sides, row.hyphens, row.wrap]).toEqual([
        'none',
        '0px',
        '0px0px0px',
        'none',
        'normal',
      ]);
      expect(row.wide).toBe(false);
    }
    // The long name takes two lines, each a whole word or more; the rest take one.
    expect(rows.map((r) => r.lines)).toEqual([1, 1, 1, 2, 1]);
  });

  test(`lists: a list in a ScrollBox scrolls in its box, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    const box = await page.locator('#boxed').evaluate((el) => ({
      overflow: getComputedStyle(el).overflowY,
      scrolls: el.scrollHeight > el.clientHeight + 1,
    }));
    expect(box).toEqual({ overflow: 'auto', scrolls: true });
  });

  test(`prose lists keep their markers under a game's reset, ${theme} (v0.56.0)`, async ({
    page,
  }) => {
    await open(page, 'desktop', theme);
    // What a game's CSS reset does to every list; the kit's rule must outweigh it.
    await page.addStyleTag({ content: 'ul, ol { list-style: none; margin: 0; padding: 0; }' });
    const look = await page.evaluate(() => {
      const of = (selector: string) => {
        const li = document.querySelector(selector) as Element;
        const list = li.parentElement as Element;
        return {
          type: getComputedStyle(list).listStyleType,
          room: parseFloat(getComputedStyle(list).paddingInlineStart),
          marker: getComputedStyle(li, '::marker').color,
          text: getComputedStyle(li).color,
        };
      };
      return {
        bullets: of('#prose > ul > li'),
        circles: of('#prose ul ul > li'),
        numbers: of('#prose > ol > li'),
        plain: getComputedStyle(document.querySelector('#normal') as Element).listStyleType,
      };
    });
    expect([look.bullets.type, look.circles.type, look.numbers.type]).toEqual([
      'disc',
      'circle',
      'decimal',
    ]);
    for (const list of [look.bullets, look.circles, look.numbers]) {
      // Room for the marker inside the page, in the text's own (visible) colour.
      expect(list.room).toBeGreaterThanOrEqual(20);
      expect(list.marker).toBe(list.text);
      expect(list.marker).not.toMatch(/rgba\(0, 0, 0, 0\)$/);
    }
    expect(look.plain).toBe('none');
  });

  test(`panel: bare has no frame, framed still has one, ${theme}`, async ({ page }) => {
    await open(page, 'desktop', theme);
    const look = (id: string) =>
      page.evaluate((panel) => {
        const style = getComputedStyle(document.querySelector(`#${panel}`) as Element);
        return [
          style.borderTopWidth,
          style.borderTopLeftRadius,
          style.boxShadow,
          style.paddingLeft,
          /rgba\(0, 0, 0, 0\)$/.test(style.backgroundColor),
        ];
      }, id);
    expect((await look('framed')).slice(0, 2)).toEqual(['1px', '28px']);
    for (const id of ['bare', 'bare-inset']) {
      expect(await look(id)).toEqual(['0px', '0px', 'none', '0px', true]);
    }
  });
}

test('the small ball is 24 px on a phone, the others as on a desktop', async ({ page }) => {
  await open(page, 'phone', 'light');
  const sizes = await page.evaluate(() =>
    ['large', 'medium', 'small'].map((size) =>
      Math.round(
        (
          document.querySelector(`[data-testid='balls-tone'] [data-sk-size='${size}']`) as Element
        ).getBoundingClientRect().width,
      ),
    ),
  );
  expect(sizes).toEqual([100, 52, 24]);
});
