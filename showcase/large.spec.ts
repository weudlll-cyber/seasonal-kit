/**
 * @file   showcase/large.spec.ts
 * @brief  At 100 % and 200 % text no kit part cuts, hides or pushes text or a control out of the
 *         window or over other content (v0.36.0).
 *
 * Responsibility: on ./LargeText's screens, at the sweep's window sizes (`SWEEP_SIZES`, K128)
 *                 with a 16 and a 32 px root font:
 *                 - the game bar holds all its controls and facts, whole, above what follows it;
 *                 - the start card hides nothing: what does not fit can be scrolled to, by
 *                   keyboard too, and no text in a fitted root is under 14 px times the root
 *                   font / 16 (since v0.42.0);
 *                 - a long result headline shows whole where the text is large;
 *                 - with the chat sheet open on a small phone no control lies partly under it;
 *                 - a panel's buttons keep their words inside, and the page does not scroll
 *                   sideways;
 *                 - the last row of a long screen ends above the phone's chat bar.
 *                 `SK_MEASURE=1` prints what it measured, for a before and after.
 * Depends on:     @playwright/test, ../src/testing/screens, ./screens, ./LargeText.tsx
 * Source:         new in the kit (the findings of Seasonal Cases, Mini Games and Bingo Royale at
 *                 v0.34.0).
 */
import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { SWEEP_SIZES } from '../src/testing/screens.js';
import { expect, test } from './csp.js';
import { floorPx, settled } from './screens.js';

const SIZES = SWEEP_SIZES.map(({ width, height }) => [width, height] as const);
const FONTS = [16, 32] as const;
type Size = (typeof SIZES)[number];

async function open(page: Page, screen: string, [width, height]: Size, font: number) {
  await page.setViewportSize({ width, height });
  await page.goto(`/?theme=light&screen=${screen}`);
  await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
  await settled(page);
}

const report = (what: string, seen: unknown): void => {
  if (process.env['SK_MEASURE'] === '1') {
    process.stdout.write(`MEASURE ${what} ${JSON.stringify(seen)}\n`);
  }
};

// The game bar: parts outside the bar or the window, facts cut short, the bar's height.
const bar = (page: Page) =>
  page.getByTestId('game-bar').evaluate((el) => {
    const box = el.getBoundingClientRect();
    const parts = [...el.querySelectorAll<HTMLElement>('.sk-bar-button, .sk-bar-fact')];
    const out = parts.filter((p) => {
      const r = p.getBoundingClientRect();
      return (
        r.width > 1 &&
        (r.top < box.top - 1 ||
          r.bottom > box.bottom + 1 ||
          r.left < -1 ||
          r.right > window.innerWidth + 1)
      );
    }).length;
    const cut = parts.filter((p) => {
      const r = p.getBoundingClientRect();
      return r.width > 1 && p.scrollWidth > p.clientWidth + 1;
    }).length;
    const under = document.querySelector('[data-testid="under-bar"]')?.getBoundingClientRect();
    return {
      height: Math.round(box.height),
      out,
      cut,
      over: Math.max(0, Math.round(box.bottom - (under?.top ?? box.bottom))),
      sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
    };
  });

// The start card: what lies above its top (never reachable), and what is hidden without a scroll.
const card = (page: Page) =>
  page.getByTestId('start-card').evaluate((el) => {
    el.scrollTop = 0;
    const box = el.getBoundingClientRect();
    const tops = [...el.querySelectorAll('*')].map((c) => c.getBoundingClientRect().top);
    const hidden = el.scrollHeight - el.clientHeight;
    const scrolls = /auto|scroll/.test(getComputedStyle(el).overflowY);
    return {
      above: Math.max(0, Math.round(box.top - Math.min(...tops))),
      hidden: Math.max(0, hidden),
      unreachable: scrolls ? 0 : Math.max(0, hidden),
      tabStop: el.tabIndex === 0,
    };
  });

// Buttons of the round the open sheet lies partly over.
const sheet = (page: Page) =>
  page.evaluate(() => {
    const dialog = document.querySelector('.sk-chat-dock-body')?.getBoundingClientRect();
    const main = document.querySelector('.sk-docked-main')?.getBoundingClientRect();
    if (!dialog || !main) throw new Error('no sheet or screen');
    const covered = [...document.querySelectorAll('.sk-docked-main button')].filter((b) => {
      const r = b.getBoundingClientRect();
      const bottom = Math.min(r.bottom, main.bottom);
      const top = Math.max(r.top, main.top);
      return bottom - top > 1 && top < dialog.bottom - 1 && bottom > dialog.top + 1;
    }).length;
    return { covered, screen: Math.round(main.height), sheet: Math.round(dialog.height) };
  });

for (const [width, height] of SIZES) {
  for (const font of FONTS) {
    const at = `${String(width)}x${String(height)} ${String(font)}px`;

    test(`the game bar holds its parts: ${at}`, async ({ page }) => {
      await open(page, 'bar', [width, height], font);
      const seen = await bar(page);
      report(`bar ${at}`, seen);
      expect([seen.out, seen.cut, seen.over, seen.sideways]).toEqual([0, 0, 0, false]);
    });

    test(`the start card hides nothing: ${at}`, async ({ page }) => {
      await open(page, 'card', [width, height], font);
      // The box makes itself a Tab stop in a ResizeObserver callback (`useScrollTabStop`), which
      // comes with a frame after the layout: two frames, then measure (it failed once in CI when
      // the measure came first).
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                done();
              });
            });
          }),
      );
      const seen = await card(page);
      report(`card ${at}`, seen);
      expect([seen.above, seen.unreachable]).toEqual([0, 0]);
      // A box that scrolls is a Tab stop; one that does not adds none.
      expect(seen.tabStop).toBe(seen.hidden > 1);
      // The floor follows the reader's root font.
      const smallest = await page.evaluate(() =>
        Math.min(
          ...[...document.querySelectorAll('[data-sk-fit-scale] *')]
            .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3))
            .map((el) => Number.parseFloat(getComputedStyle(el).fontSize)),
        ),
      );
      expect(smallest).toBeGreaterThanOrEqual((await floorPx(page)) - 0.5);
    });

    test(`the panel and the headline keep their words: ${at}`, async ({ page }) => {
      await open(page, 'panel', [width, height], font);
      const seen = await page.evaluate(() => {
        const panel = document.querySelector('.sk-panel')?.getBoundingClientRect();
        const buttons = [...document.querySelectorAll<HTMLElement>('.sk-panel .sk-btn')];
        const head = document.querySelector<HTMLElement>('.sk-result-head h2');
        return {
          cutButtons: buttons.filter(
            (b) =>
              b.scrollWidth > b.clientWidth + 1 ||
              b.getBoundingClientRect().right > (panel?.right ?? 0) + 1,
          ).length,
          sideways: document.documentElement.scrollWidth > window.innerWidth + 1,
          headlineCut: Math.max(0, (head?.scrollHeight ?? 0) - (head?.clientHeight ?? 0)),
        };
      });
      report(`panel ${at}`, seen);
      expect([seen.cutButtons, seen.sideways]).toEqual([0, false]);
      // A headline is whole, however long the sentence (since v0.64.0).
      expect(seen.headlineCut).toBeLessThanOrEqual(1);
    });
  }
}

// The result's first part: one screen high at normal text, as its content needs at large text in a
// narrow place (BACKLOG 73), where Mini Games had a rule of its own.
const firstPart = (page: Page) =>
  page.getByTestId('result-first').evaluate((el) => ({
    cut: Math.max(0, el.scrollHeight - el.clientHeight),
    // The CSS height (the content box's: the part has padding and a border).
    height: Number.parseFloat(getComputedStyle(el).height),
    window: window.innerHeight,
    // What `--sk-result-top` comes to (the game's own value, 4.5 rem by default), measured on a box.
    top: (() => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--sk-result-top)';
      document.body.append(probe);
      const high = probe.getBoundingClientRect().height;
      probe.remove();
      return high;
    })(),
  }));

for (const [width, height] of SIZES) {
  test(`a board result's first part keeps one screen at 100 %: ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await open(page, 'board-result', [width, height], 16);
    const seen = await firstPart(page);
    report(`board16 ${String(width)}x${String(height)}`, seen);
    // Nothing changed where the text is not large: the part is the window less the bar (`--sk-result-top`).
    expect(Math.abs(seen.height - (seen.window - seen.top))).toBeLessThanOrEqual(1);
  });

  test(`a board result's first part grows with its content at 200 %: ${String(width)}x${String(height)}`, async ({
    page,
  }) => {
    await open(page, 'board-result', [width, height], 32);
    const seen = await firstPart(page);
    report(`board32 ${String(width)}x${String(height)}`, seen);
    // Where the window is wide even for 200 % text (1920 px), the part keeps its screen as before.
    if (width <= 1600) expect(seen.cut).toBe(0);
  });
}

for (const [width, height] of SIZES.filter(([w]) => w < 600)) {
  for (const font of FONTS) {
    const at = `${String(width)}x${String(height)} ${String(font)}px`;

    test(`no control lies partly under the open sheet: ${at}`, async ({ page }) => {
      await open(page, 'round', [width, height], font);
      await page.getByTestId('chat-bar').click();
      await settled(page);
      const seen = await sheet(page);
      report(`sheet ${at}`, seen);
      // A tall phone keeps the sheet over the screen, which Close or Escape gives back.
      if (height <= 640) expect(seen.covered).toBe(0);
    });

    test(`the last row ends above the chat bar: ${at}`, async ({ page }) => {
      await open(page, 'round', [width, height], font);
      const seen = await page.evaluate(() => {
        const main = document.querySelector('.sk-docked-main');
        const dock = document.querySelector('.sk-chat-dock')?.getBoundingClientRect();
        if (!main || !dock) throw new Error('no screen or dock');
        main.scrollTop = main.scrollHeight;
        const last = [...main.querySelectorAll('button')].at(-1)?.getBoundingClientRect();
        return { last: Math.round(last?.bottom ?? 0), bar: Math.round(dock.top) };
      });
      report(`lastrow ${at}`, seen);
      expect(seen.last).toBeLessThanOrEqual(seen.bar);
    });
  }
}

// The test round's badge, switch and "Coming soon" notice (v0.50.0, K139): at the sizes and fonts
// above, nothing is cut or outside the window, the badge is whole and not under the text floor,
// and axe finds nothing on the whole screen.
for (const [width, height] of SIZES) {
  for (const font of FONTS) {
    const at = `${String(width)}x${String(height)} ${String(font)}px`;

    test(`the TEST badge and the switch are whole and clean: ${at}`, async ({ page }) => {
      await open(page, 'test-round', [width, height], font);
      const badge = page.getByTestId('test-badge');
      await expect(badge).toBeVisible();
      const seen = await badge.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return {
          inside: r.left >= -1 && r.right <= window.innerWidth + 1,
          whole: el.scrollWidth <= el.clientWidth + 1,
          size: Number.parseFloat(getComputedStyle(el).fontSize),
        };
      });
      expect([seen.inside, seen.whole]).toEqual([true, true]);
      expect(seen.size).toBeGreaterThanOrEqual((await floorPx(page)) - 0.5);
      // The switch is a switch and flips; its target is the kit's 44 px.
      const toggle = page.getByRole('switch');
      await expect(toggle).toHaveAttribute('aria-checked', 'false');
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
      expect((await toggle.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(43.5);
      const found = await new AxeBuilder({ page }).analyze();
      expect(found.violations).toEqual([]);
    });

    test(`the "Coming soon" notice is whole and clean: ${at}`, async ({ page }) => {
      await open(page, 'testers-only', [width, height], font);
      const notice = page.getByRole('region', { name: 'Coming soon' });
      await expect(notice).toBeVisible();
      const box = await notice.boundingBox();
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(-1);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 1);
      const found = await new AxeBuilder({ page }).analyze();
      expect(found.violations).toEqual([]);
    });
  }
}
