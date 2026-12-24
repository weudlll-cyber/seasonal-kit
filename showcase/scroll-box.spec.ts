/**
 * @file   showcase/scroll-box.spec.ts
 * @brief  The kit's "More below" sign in a real browser (v0.47.0, K135).
 *
 * Responsibility: on ./ScrollScreen's boxes with the real stylesheet: a long list shows the sign and a short one
 *                 does not; the words are out of flow over the box's bottom edge (an overlay since v0.67.0; a
 *                 border up to v0.66.11), so the box's height never changes when the sign comes or goes; at the
 *                 end of the list the words go; and the probe and the floors count the same with the sign.
 * Depends on:     @playwright/test, ../src/testing/probe, ./screens
 * Source:         seasonal-bingo-royale e2e/scrollSign.spec.ts at 829864a, for the kit's sign.
 */
import type { Page } from '@playwright/test';

import { probe, wholeCount } from '../src/testing/probe.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

async function open(page: Page): Promise<void> {
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto('/?theme=light&screen=scroll-box');
  await settled(page);
}

// The long box's words as the style gives them, and the box's own size.
const sign = (page: Page) =>
  page.locator('#long').evaluate((box) => {
    const s = getComputedStyle(box, '::after');
    return { content: s.content, colour: s.color, scrollHeight: box.scrollHeight };
  });

test('a long list shows the sign, a short one does not', async ({ page }) => {
  await open(page);
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'true');
  await expect(page.locator('#short')).toHaveAttribute('data-sk-more', 'false');
  expect((await sign(page)).content).toContain('More below');
  const short = await page
    .locator('#short')
    .evaluate((box) => getComputedStyle(box, '::after').content);
  expect(['none', 'normal', '']).toContain(short);
  // For a screen reader the box says it; the sign itself has an empty alternative.
  await expect(page.locator('#long')).toHaveAttribute('aria-describedby', /.+/);
  await expect(page.locator('#short')).not.toHaveAttribute('aria-describedby', /.+/);
});

test("the words lie out of flow over the box's bottom edge and take no room (G2)", async ({
  page,
}) => {
  await open(page);
  const seen = await page.locator('#long').evaluate((box) => {
    const s = getComputedStyle(box, '::after');
    const words = {
      position: s.position,
      events: s.pointerEvents,
      ground: s.backgroundColor,
      border: s.borderTopWidth,
    };
    const outer = (): number => box.getBoundingClientRect().height;
    const strip = Number.parseFloat(
      getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height'),
    );
    const border = Number.parseFloat(getComputedStyle(box).borderBottomWidth);
    const sizing = getComputedStyle(box).boxSizing;
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const withStrip = outer();
    box.setAttribute('data-sk-scrolls', 'false');
    box.setAttribute('data-sk-more', 'false');
    return { ...words, strip, border, rem, sizing, withStrip, without: outer() };
  });
  expect([seen.position, seen.events, seen.sizing]).toEqual(['fixed', 'none', 'border-box']);
  // The words' need (v0.60.5): the small text, 0.875rem, and one --sk-space-1, 0.5rem: 1.375rem (2.25rem before).
  expect(seen.strip).toBeCloseTo(1.375 * seen.rem, 1);
  // G2: the outer height is the same with the strip and without it.
  expect(seen.withStrip).toBe(seen.without);
  expect(seen.ground).toMatch(/rgba\(0, 0, 0, 0\)$/);
  // The strip is no border of the box (v0.67.0): the box's own bottom border stays 0 until the fold sets one.
  expect(seen.border).toBe(0);
});

test("the words stand on the strip: the box's width, down to its bottom edge", async ({ page }) => {
  await open(page);
  const seen = await page.locator('#long').evaluate((box) => {
    const r = box.getBoundingClientRect();
    const s = getComputedStyle(box, '::after');
    return {
      width: Number.parseFloat(s.width) - r.width,
      height:
        Number.parseFloat(s.height) -
        Number.parseFloat(getComputedStyle(box).getPropertyValue('--sk-scroll-fade-height')),
      gap: window.innerHeight - Number.parseFloat(s.bottom) - r.bottom,
    };
  });
  expect(Math.abs(seen.width)).toBeLessThanOrEqual(1);
  expect(Math.abs(seen.height)).toBeLessThanOrEqual(1);
  expect(Math.abs(seen.gap)).toBeLessThanOrEqual(1);
});

test('at the end of the list the sign goes', async ({ page }) => {
  await open(page);
  await page.locator('#long').evaluate((box) => {
    box.scrollTop = box.scrollHeight;
  });
  await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'false');
  expect((await sign(page)).content).not.toContain('More below');
});

test('the probe and the floors give the same counts with the sign and without it', async ({
  page,
}) => {
  await open(page);
  // The sign lies over the box's last 22 px (an overlay since v0.67.0): the probe finds the same with the sign and
  // without it, and so do the rows whole in the box: since v0.67.6 (K247) the fifth, in the strip, is faded by a
  // pixel mask, which the probe does not count (v0.67.4 to v0.67.5 faded it by opacity, one row fewer).
  const withSign = { rows: await wholeCount(page, '#long .row'), probe: await probe(page) };
  await page.locator('#long').evaluate((box) => {
    box.setAttribute('data-sk-more', 'false');
  });
  const without = { rows: await wholeCount(page, '#long .row'), probe: await probe(page) };
  expect([withSign.rows, without.rows]).toEqual([5, 5]);
  expect(withSign.probe).toEqual(without.probe);
});

test('the last row scrolls clear of the sign, and nothing jumps when it goes', async ({ page }) => {
  await open(page);
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  await expect(page.locator('#short')).toHaveAttribute('data-sk-scrolls', 'false');
  const seen = await box.evaluate((el) => {
    const outer = (): number => el.getBoundingClientRect().height;
    const before = outer();
    const strip = Number.parseFloat(
      getComputedStyle(el).getPropertyValue('--sk-scroll-fade-height'),
    );
    const rows = [...el.querySelectorAll('.row')];
    el.scrollTop = el.scrollHeight;
    const last = rows[rows.length - 1]?.getBoundingClientRect().bottom ?? 0;
    return { strip, gap: el.getBoundingClientRect().bottom - last, before, after: outer() };
  });
  // At the end the last row stands at the box's bottom edge, clear of the sign, which goes; the box never changed size.
  expect(seen.strip).toBeGreaterThan(20);
  expect(seen.gap).toBeGreaterThanOrEqual(-1);
  expect(seen.after).toBe(seen.before);
  await expect(box).toHaveAttribute('data-sk-more', 'false');
});

test('a box with only a limit and content a little over it settles: no ResizeObserver notice, no size that changes', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const w = window as unknown as { skLoops: number };
    w.skLoops = 0;
    window.addEventListener('error', (e) => {
      if (e.message.includes('ResizeObserver')) w.skLoops += 1;
    });
  });
  await open(page);
  const heights = await page.locator('#near').evaluate(
    (el) =>
      new Promise<number[]>((done) => {
        const seen: number[] = [];
        const tick = (): void => {
          seen.push(el.clientHeight);
          if (seen.length < 30) setTimeout(tick, 100);
          else done(seen);
        };
        tick();
      }),
  );
  expect(new Set(heights).size).toBe(1);
  expect(await page.evaluate(() => (window as unknown as { skLoops: number }).skLoops)).toBe(0);
});

test('a window that gives the box room long after the strip came on takes the strip off (v0.60.4)', async ({
  page,
}) => {
  await open(page);
  const box = page.locator('#long');
  // The content's own height (the strip is the border, outside it): the box 10 px below it scrolls; 1 px above it, not.
  const rows = await box.evaluate((el) => el.scrollHeight);
  await box.evaluate((el, h) => (el.style.height = `${String(h)}px`), rows - 10);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'true');
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await box.evaluate((el, h) => (el.style.height = `${String(h)}px`), rows + 1);
  await expect(box).toHaveAttribute('data-sk-scrolls', 'false');
});

// WCAG relative luminance of a computed `rgb(r, g, b)` colour.
function luminance(rgb: string): number {
  const parts = (/rgba?\((\d+), (\d+), (\d+)/.exec(rgb) ?? []).slice(1).map(Number);
  const [r = 0, g = 0, b = 0] = parts.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const theme of ['light', 'dark']) {
  test(`the words are 4.5:1 or more on the page's colour behind them, ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto(`/?theme=${theme}&screen=scroll-box`);
    await settled(page);
    const seen = await sign(page);
    // The strip is clear: the words stand on the first opaque ground behind the box.
    const ground = await page.locator('#long').evaluate((box) => {
      for (let n: Element | null = box; n; n = n.parentElement) {
        const c = getComputedStyle(n).backgroundColor;
        if (!/rgba\(.*, 0\)$/.test(c) && c !== 'transparent') return c;
      }
      return 'rgb(255, 255, 255)';
    });
    const [hi, lo] = [luminance(seen.colour), luminance(ground)].sort((a, b) => b - a);
    expect(((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
}

// G6: the words are fixed, so what stands around the box must not move them or let them show outside it.
async function wrapBox(page: Page, style: string): Promise<void> {
  await page.locator('#long').evaluate((box, css) => {
    const wrap = document.createElement('div');
    wrap.id = 'wrap';
    wrap.style.cssText = css;
    box.before(wrap);
    wrap.append(box);
  }, style);
}

for (const [kind, css] of [
  ['container-type', 'container-type: size; width: 500px; height: 300px; margin: 40px'],
  ['transformed', 'transform: translate(10px, 20px); width: 500px; margin: 40px'],
] as const) {
  test(`the words stay in the box’s strip inside a ${kind} ancestor (G6a)`, async ({ page }) => {
    await open(page);
    await wrapBox(page, css);
    await expect(page.locator('#long')).toHaveAttribute('data-sk-more', 'true');
    expect((await probe(page)).signWords).toEqual([]);
  });
}

// A box that a clipping ancestor has scrolled out of view whole: `position-visibility: anchors-visible` hides the words
// with it. (A box cut off only in part still shows them outside the cut: the probe's `signWords` names that.) Each picture is taken after two frames: WebKit places the anchored words a frame late.
test('the words do not show for a box an ancestor has cut off whole (G6b)', async ({ page }) => {
  await open(page);
  await wrapBox(page, 'overflow: auto; height: 60px; width: 500px; margin: 40px');
  await page.locator('#wrap').evaluate((w) => {
    w.prepend(Object.assign(document.createElement('div'), { style: 'height: 100px' }));
  });
  const under = { x: 40, y: 220, width: 300, height: 50 };
  const shot = (): Promise<Buffer> => settled(page).then(() => page.screenshot({ clip: under }));
  const flip = (more: boolean): Promise<void> =>
    page.locator('#long').evaluate((box, m) => {
      box.setAttribute('data-sk-more', String(m));
    }, more);
  // Control: with nothing cutting the box off, the words are in the picture.
  await page.locator('#wrap').evaluate((w) => {
    w.style.overflow = 'visible';
  });
  const shown = await shot();
  await flip(false);
  expect(shown.equals(await shot())).toBe(false);
  // Cut off, they are not.
  await flip(true);
  await page.locator('#wrap').evaluate((w) => {
    w.style.overflow = 'auto';
  });
  const cut = await shot();
  await flip(false);
  expect(cut.equals(await shot())).toBe(true);
});

// A box a clipping ancestor cuts off in part: its bottom edge is out of the clip, so no word shows below the cut
// (G6b; `data-sk-edge`, one IntersectionObserver in ../src/scrollMore).
test('the words do not show while the box’s bottom edge is cut off by an ancestor, and come back when it shows', async ({
  page,
}) => {
  await open(page);
  await wrapBox(page, 'overflow: auto; height: 60px; width: 500px; margin: 40px');
  const box = page.locator('#long');
  await expect(box).toHaveAttribute('data-sk-edge', 'cut');
  // The box starts 40 px down and is 120 px high: its strip lies below the 100 px the wrapper shows.
  const strip = { x: 40, y: 124, width: 300, height: 36 };
  const flip = async (more: boolean): Promise<Buffer> => {
    await box.evaluate((el, m) => {
      el.setAttribute('data-sk-more', String(m));
    }, more);
    return page.screenshot({ clip: strip });
  };
  const cut = await flip(true);
  expect(cut.equals(await flip(false))).toBe(true);
  // Taller wrapper: the edge shows, and so do the words.
  await flip(true);
  await page.locator('#wrap').evaluate((w) => {
    w.style.height = '200px';
  });
  await expect(box).toHaveAttribute('data-sk-edge', 'seen');
  const seen = await flip(true);
  expect(seen.equals(await flip(false))).toBe(false);
});
