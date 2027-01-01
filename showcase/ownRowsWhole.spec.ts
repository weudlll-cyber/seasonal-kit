/**
 * @file   showcase/ownRowsWhole.spec.ts
 * @brief  A list that holds the viewer's own row at its foot shows whole rows above it, stands clear of the scrollbar and fades lightly (K365).
 *
 * Responsibility: on the blocks screen (`?screen=blocks`, every list form of Panel and Ranking in a box that is lower than its
 *                 rows, the own row held at the foot) and on the bench's narrow panel, at 1280 x 630 and 1279 x 663 at a ratio of
 *                 1.5 and at 412 x 915 at 2.625, in light and dark, at a root font of 16 and 32 px, with the browser's own
 *                 scrollbars (Playwright hides them unless told not to):
 *                 1. above a held row no row's text box crosses the held row's top edge or the shadow's band: a row is seen
 *                    whole or not at all (the text boxes are read, not the kit's mark);
 *                 2. no painted box stands outside the held row's box at its right: the foot shadow is as wide as the held row,
 *                    not as the box with its scrollbar (the shadow's used width, in a box that has a scrollbar);
 *                 3. the shadow is a light fade: its ink is at most 14 % opaque (the colour the shadow is drawn in, read as
 *                    the browser resolves it), where 24 % read as a solid grey band;
 *                 4. a panel's heading breaks between words only (every word's boxes are on one line), and the ▲ of a row that
 *                    moved up stands clear of its place (its painted pixels, found in a colour nothing else has).
 *                 Each fails on the code of v0.69.1 (the kit's css/ and ownHeld.ts of that tag) and passes now.
 * Depends on:     @playwright/test, ./csp, ./ownHeldShared (`readAreas`), ./screens (`settled`), ../src/testing/captureWindow
 * Source:         new in the kit (K365): the kit planner's look at the blocks screen on 2027-01-01.
 */
import type { Page } from '@playwright/test';

import { setRootFont } from '../src/testing/captureWindow.js';
import { expect, test } from './csp.js';
import { readAreas } from './ownHeldShared.js';
import { settled } from './screens.js';

// The scrollbar is real (Playwright launches Chromium with `--hide-scrollbars`), so the strip the rows stop short of exists.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });
test.skip(({ browserName }) => browserName !== 'chromium', 'the foot shadow is anchored: Chromium');

const WINDOWS = [
  { name: '1280x630', width: 1280, height: 630, scale: 1.5, desktop: true },
  { name: '1279x663', width: 1279, height: 663, scale: 1.5, desktop: true },
  { name: '412x915', width: 412, height: 915, scale: 2.625, desktop: false },
] as const;
const FONTS = [16, 32] as const;
const THEMES = ['light', 'dark'] as const;

const HELD = '.sk-scroll-box [data-sk-own][data-sk-own-held="foot"]';

async function open(page: Page, theme: string, font: number): Promise<void> {
  await page.goto(`/?screen=blocks&theme=${theme}`);
  await page.locator(HELD).first().waitFor();
  await setRootFont(page, font);
  await settled(page);
}

// Every text box in a held row's box that is seen (no ancestor of it is drawn out) and lies over the band or crosses the
// held row's top, as one line each.
function crossings(page: Page): Promise<{ held: number; found: string[] }> {
  return page.evaluate((held) => {
    const found: string[] = [];
    const rows = [...document.querySelectorAll<HTMLElement>(held)];
    const seen = (el: Element, box: Element): boolean => {
      for (let e: Element | null = el; e && e !== box; e = e.parentElement)
        if (getComputedStyle(e).opacity === '0') return false;
      return true;
    };
    // The text nodes of a box that are its own (not a nested box's, not the held row's) and are seen.
    const texts = (box: HTMLElement, row: HTMLElement): Text[] => {
      const out: Text[] = [];
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        const el = n.parentElement as HTMLElement;
        const own = el.closest('.sk-scroll-box') === box && !row.contains(el);
        if (own && n.data.trim() !== '' && seen(el, box)) out.push(n);
      }
      return out;
    };
    for (const row of rows) {
      const box = row.closest('.sk-scroll-box') as HTMLElement;
      const foot = box.getBoundingClientRect().bottom;
      const band = Number.parseFloat(getComputedStyle(row).getPropertyValue('--sk-own-band')) || 0;
      const line = row.getBoundingClientRect().top - band;
      for (const n of texts(box, row)) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const q of range.getClientRects())
          if (q.height > 0 && q.bottom > line + 0.5 && q.top < foot)
            found.push(
              `"${n.data.trim()}" ${String(q.top)}..${String(q.bottom)} over ${String(line)}`,
            );
      }
    }
    return { held: rows.length, found };
  }, HELD);
}

interface Shadow {
  /** Lists that scroll by themselves (a row of a list the page carries is held against the window, and flips as it scrolls). */
  readonly boxes: { strip: number; shadow: number; row: number; alpha: number }[];
}

// Per list box that scrolls by itself and holds its own row at the foot: the scrollbar's strip, the foot shadow's used width,
// the held row's width and the alpha of the shadow's ink as the browser resolves it.
function shadows(page: Page): Promise<Shadow> {
  return page.evaluate((held) => {
    const boxes: Shadow['boxes'] = [];
    for (const row of document.querySelectorAll<HTMLElement>(held)) {
      const box = row.closest('.sk-scroll-box') as HTMLElement;
      if (box.scrollHeight <= box.clientHeight + 1) continue;
      const probe = document.createElement('i');
      probe.style.background = 'var(--sk-list-shadow-ink)';
      box.append(probe);
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      boxes.push({
        strip: box.offsetWidth - box.clientWidth - 2 * box.clientLeft,
        shadow: Number.parseFloat(getComputedStyle(box, '::after').width),
        row: row.getBoundingClientRect().width,
        alpha: Number(/\/\s*([\d.]+)\s*\)$/.exec(colour)?.[1] ?? 1),
      });
    }
    return { boxes };
  }, HELD);
}

// The words of every panel heading whose boxes lie on more than one line: a word broken inside.
async function brokenWords(page: Page, font: number): Promise<string[]> {
  await page.goto(`/?screen=bench&recording=panel-narrow&frame=fitted&font=${String(font)}`);
  await page.locator('.sk-panel-title').first().waitFor();
  await settled(page);
  return page.evaluate(() => {
    const out: string[] = [];
    for (const title of document.querySelectorAll('.sk-panel-title')) {
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null)
        for (const word of n.data.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(n, word.index);
          range.setEnd(n, word.index + word[0].length);
          const lines = new Set([...range.getClientRects()].map((q) => Math.round(q.top)));
          if (lines.size > 1) out.push(word[0]);
        }
    }
    return out;
  });
}

// The css px from the right edge of the ▲ of a row that moved up to the left edge of its place: the options form, whose place
// reads "#4" (the game's format), the widest a place is in the forms; the triangle is painted in a colour nothing else has.
async function markGap(page: Page, font: number): Promise<{ gap: number; rem: number } | null> {
  await page.goto(`/?screen=bench&recording=ranking-options&frame=plain&font=${String(font)}`);
  await page.locator('[data-sk-moved] > .sk-rank-place').first().waitFor();
  await setRootFont(page, font);
  await page.addStyleTag({ content: '.sk-ranking { --sk-color-success: rgb(255, 0, 255); }' });
  await settled(page);
  const cell = page.locator('[data-sk-moved]:not([data-sk-medal]) > .sk-rank-place').first();
  await cell.evaluate((el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  await settled(page);
  const at = await cell.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el.firstChild as Text);
    const s = window.devicePixelRatio;
    const area = {
      x: Math.floor(r.left * s),
      y: Math.floor(r.top * s),
      w: Math.ceil(r.width * s),
      h: Math.ceil(r.height * s),
    };
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    return { area, scale: s, textLeft: range.getBoundingClientRect().left, rem };
  });
  const px = (await readAreas(page, [at.area]))[0] as number[];
  let right = -1;
  for (let p = 0; p < px.length; p += 4)
    if ((px[p] as number) > 200 && (px[p + 1] as number) < 80 && (px[p + 2] as number) > 200)
      right = Math.max(right, (p / 4) % at.area.w);
  return right < 0 ? null : { gap: at.textLeft - (at.area.x + right + 1) / at.scale, rem: at.rem };
}

for (const win of WINDOWS) {
  for (const font of FONTS) {
    for (const theme of THEMES) {
      test.describe(`a held own row at ${win.name} at ${String(win.scale)}, root font ${String(font)} px, ${theme}`, () => {
        test.use({
          viewport: { width: win.width, height: win.height },
          deviceScaleFactor: win.scale,
        });

        test('no row above it is cut through its text, and none lies under the shadow', async ({
          page,
        }) => {
          await open(page, theme, font);
          const { held, found } = await crossings(page);
          if (win.desktop)
            expect(held, 'a list that holds its own row at the foot').toBeGreaterThan(0);
          expect(found).toEqual([]);
        });

        test('nothing grey stands beside the held row, in the scrollbar’s strip', async ({
          page,
        }) => {
          await open(page, theme, font);
          const { boxes } = await shadows(page);
          if (win.desktop)
            expect(boxes.length, 'lists that scroll by themselves').toBeGreaterThan(0);
          for (const [i, b] of boxes.entries()) {
            expect(b.strip, `list ${String(i)} has a scrollbar strip`).toBeGreaterThan(0);
            expect(
              b.shadow,
              `list ${String(i)}: the shadow is as wide as the row`,
            ).toBeLessThanOrEqual(b.row + 0.5);
          }
        });

        test('the shadow is a light fade, its ink at most 14 % opaque', async ({ page }) => {
          await open(page, theme, font);
          const { boxes } = await shadows(page);
          if (win.desktop)
            expect(boxes.length, 'lists that scroll by themselves').toBeGreaterThan(0);
          for (const [i, b] of boxes.entries())
            expect(b.alpha, `list ${String(i)}`).toBeLessThanOrEqual(0.14);
        });
      });
    }
  }

  test.describe(`the heading and the mark at ${win.name}`, () => {
    test.use({ viewport: { width: win.width, height: win.height }, deviceScaleFactor: win.scale });

    for (const font of FONTS) {
      test(`a panel's heading breaks between words only at a root font of ${String(font)} px`, async ({
        page,
      }) => {
        expect(await brokenWords(page, font)).toEqual([]);
      });

      test(`the ▲ of a row that moved up is clear of its place at a root font of ${String(font)} px`, async ({
        page,
      }) => {
        const found = await markGap(page, font);
        expect(found, 'the triangle is painted').not.toBeNull();
        const { gap, rem } = found as { gap: number; rem: number };
        expect(gap, 'css px from the triangle to the place').toBeGreaterThanOrEqual(0.2 * rem);
      });
    }
  });
}
