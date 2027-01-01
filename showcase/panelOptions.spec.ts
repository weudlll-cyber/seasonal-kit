/**
 * @file   showcase/panelOptions.spec.ts
 * @brief  The Panel options of the website's inventory (K370) on a real browser: solid, band, wash, ground, a head with only a link.
 *
 * Responsibility: each option's recording on a plain page (`?screen=bench&recording=panel-<form>&frame=plain`: the panel alone, so
 *                 no other block sets the page's width), at 1280 x 630 and 1279 x 663 at a ratio of 1.5 and at 412 x 915 at
 *                 2.625, in light and dark, at a root font of 16 and 32 px:
 *                 - `band` reaches the panel's frame at the top and at both sides (the band's edge is the padding box's, whatever
 *                   the padding is at that window) and the panel clips at its rounded frame;
 *                 - `wash` fills the panel's padding box, lies behind its words (a negative layer inside the panel's own
 *                   stacking context), takes no pointer and is hidden from readers;
 *                 - `look="solid"` has an opaque ground;
 *                 - `--sk-panel-ground` sets the ground of the panel that carries it, and a panel inside it keeps its own;
 *                 - a panel with no title and an aside has no heading, its link stands in the head at the panel's end and the
 *                   section is named by its label;
 *                 - each panel is no wider than the window, and nothing in it is wider than the panel.
 * Depends on:     @playwright/test, ./csp, ./screens (`settled`), ../src/testing/captureWindow (`setRootFont`)
 * Source:         new in the kit (K370): the website's Panel inventory (PR 192, needs 1 to 8).
 */
import type { Page } from '@playwright/test';

import { setRootFont } from '../src/testing/captureWindow.js';
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const WINDOWS = [
  { name: '1280x630', width: 1280, height: 630, scale: 1.5 },
  { name: '1279x663', width: 1279, height: 663, scale: 1.5 },
  { name: '412x915', width: 412, height: 915, scale: 2.625 },
] as const;
const FONTS = [16, 32] as const;
const THEMES = ['light', 'dark'] as const;
const FORMS = ['solid', 'band', 'wash', 'ground', 'more'] as const;
type Form = (typeof FORMS)[number];

async function open(page: Page, form: Form, theme: string, font: number): Promise<void> {
  await page.goto(`/?screen=bench&recording=panel-${form}&frame=plain&theme=${theme}`);
  await page.locator('.sk-panel-block').first().waitFor();
  await setRootFont(page, font);
  await settled(page);
}

// What no option may break: the panel is in the window and nothing inside it is wider than it.
function fits(page: Page): Promise<{ past: boolean; wide: boolean }> {
  return page.evaluate(() => {
    const panel = document.querySelector('.sk-panel-block') as HTMLElement;
    const box = panel.getBoundingClientRect();
    return {
      past: box.right > window.innerWidth + 1 || box.left < -1,
      wide: panel.scrollWidth > panel.clientWidth + 1,
    };
  });
}

// The distance of the band's top, left and right edges from the outermost panel's padding box, and whether the panel clips.
function bandOffsets(
  page: Page,
): Promise<{ top: number; left: number; right: number; clip: string }> {
  return page.evaluate(() => {
    const panel = document.querySelector('.sk-panel-block') as HTMLElement;
    const r = panel.getBoundingClientRect();
    const s = getComputedStyle(panel);
    const b = (document.querySelector('.sk-panel-band') as HTMLElement).getBoundingClientRect();
    return {
      top: b.top - (r.top + parseFloat(s.borderTopWidth)),
      left: b.left - (r.left + parseFloat(s.borderLeftWidth)),
      right: b.right - (r.right - parseFloat(s.borderRightWidth)),
      clip: s.overflowX,
    };
  });
}

function washRead(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const panel = document.querySelector('.sk-panel-block') as HTMLElement;
    const el = document.querySelector('.sk-panel-wash') as HTMLElement;
    const r = panel.getBoundingClientRect();
    const ps = getComputedStyle(panel);
    const b = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const near = (a: number, c: number): boolean => Math.abs(a - c) <= 1;
    return {
      fills:
        near(b.top, r.top + parseFloat(ps.borderTopWidth)) &&
        near(b.left, r.left + parseFloat(ps.borderLeftWidth)) &&
        near(b.right, r.right - parseFloat(ps.borderRightWidth)),
      z: s.zIndex,
      pointer: s.pointerEvents,
      hidden: el.getAttribute('aria-hidden'),
      isolated: ps.isolation,
    };
  });
}

// The alpha of the panel's ground: a computed colour names it after a slash (`color(... / 0.5)`) or as a fourth number.
function groundAlpha(page: Page): Promise<number> {
  return page.evaluate(() => {
    const ground = getComputedStyle(
      document.querySelector('.sk-panel-block') as HTMLElement,
    ).backgroundColor;
    const m =
      /\/\s*([\d.]+)\s*\)$/.exec(ground) ?? /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)$/.exec(ground);
    return m ? Number(m[1]) : 1;
  });
}

function groundRead(
  page: Page,
): Promise<{ outer: string; inner: string; inset: string; card: string }> {
  return page.evaluate(() => {
    const colour = (css: string): string => {
      const probe = document.createElement('div');
      probe.style.background = css;
      document.body.append(probe);
      const value = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return value;
    };
    const [outer = '', inner = ''] = [
      ...document.querySelectorAll<HTMLElement>('.sk-panel-block'),
    ].map((p) => getComputedStyle(p).backgroundColor);
    return {
      outer,
      inner,
      inset: colour('var(--sk-color-surface-2)'),
      card: colour('var(--sk-color-card)'),
    };
  });
}

function moreRead(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const section = document.querySelector('.sk-panel-block') as HTMLElement;
    const link = section.querySelector('.sk-panel-head a')?.getBoundingClientRect();
    const head = section.querySelector('.sk-panel-head')?.getBoundingClientRect();
    return {
      headings: section.querySelectorAll('h1, h2, h3, h4, h5, h6').length,
      label: section.getAttribute('aria-label'),
      inHead: !!link && !!head && link.top >= head.top - 1 && link.bottom <= head.bottom + 1,
      atEnd: !!link && !!head && head.right - link.right <= 1,
    };
  });
}

test.describe('the panel options', () => {
  for (const w of WINDOWS) {
    for (const font of FONTS) {
      for (const theme of THEMES) {
        test(`hold at ${w.name} at ${String(w.scale)}, ${String(font)} px, ${theme}`, async ({
          page,
        }) => {
          await page.setViewportSize({ width: w.width, height: w.height });
          for (const form of FORMS) {
            await open(page, form, theme, font);
            expect(await fits(page), form).toEqual({ past: false, wide: false });
            if (form === 'band') {
              const band = await bandOffsets(page);
              expect(band.clip).toBe('clip');
              for (const edge of [band.top, band.left, band.right])
                expect(Math.abs(edge)).toBeLessThanOrEqual(1);
            }
            if (form === 'wash') {
              expect(await washRead(page)).toEqual({
                fills: true,
                z: '-1',
                pointer: 'none',
                hidden: 'true',
                isolated: 'isolate',
              });
            }
            if (form === 'solid') expect(await groundAlpha(page)).toBe(1);
            if (form === 'ground') {
              const ground = await groundRead(page);
              expect(ground.outer).not.toBe(ground.card);
              expect(ground.inner).toBe(ground.inset);
            }
            if (form === 'more') {
              expect(await moreRead(page)).toEqual({
                headings: 0,
                label: 'Next game',
                inHead: true,
                atEnd: true,
              });
            }
          }
        });
      }
    }
  }
});
