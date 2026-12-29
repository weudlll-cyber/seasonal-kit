/**
 * @file   showcase/fitGuaranteeGrid.spec.ts
 * @brief  The fit's corrections of v0.60.3 (K168), proved on ./sweep's fitted test screens.
 *
 * Responsibility: what Mini Games' rounds 15 and 16, Cases and Bingo's §28 found, each as it shows in a browser:
 *                 - a fit root that is a grid row of its screen (`?screen=fitted-grid`) keeps the height its
 *                   content needs in the phone view, at a 32 px root font at 1280x720 and at 24 px at 390x844:
 *                   nothing lies over the rows below it, nothing is cut and the page scrolls;
 *                 - a root with a height of its own below its box's (`?screen=fitted&short`) fits its box: the
 *                   page and the box have no scrollbar, every part is whole in the box, no text is under the
 *                   floor and nothing is cut off or over another part, at 1280x720, 1024x600 and 1278x629;
 *                 - the probe waits for a list gliding to new places, so it names no overlapping control;
 *                 - after load the showcase's fitted screens raise no "ResizeObserver loop" notice.
 *                 Runs with ./fitGuarantee.spec.ts: only where `SK_FIT_PROOF` is set (../playwright.config.ts).
 * Depends on:     @playwright/test, ../src/testing, ./screens
 * Source:         new in the kit (K168, v0.60.3).
 */
import type { Page } from '@playwright/test';

import { probe } from '../src/testing/index.js';
import { expect, test } from './csp.js';
import { openFitted, settled, steady } from './screens.js';

// A box's edges in the window, by selector.
const boxOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      top: r.top,
      bottom: r.bottom,
      height: r.height,
      over: el.scrollHeight - el.clientHeight,
    };
  });

for (const w of [
  { width: 1280, height: 720, font: 32 },
  { width: 390, height: 844, font: 24 },
]) {
  test.describe(`a fit root that is a grid row, ${String(w.width)}x${String(w.height)} at ${String(w.font)} px`, () => {
    test.use({ viewport: { width: w.width, height: w.height } });

    test('keeps its content’s height: nothing lies over the rows below, nothing is cut, the page scrolls', async ({
      page,
    }) => {
      await openFitted(page, 'fitted-grid', w.font);
      expect(await page.evaluate(() => document.documentElement.dataset['skView'])).toBe('phone');
      const stage = await boxOf(page, '.sweep-grid-stage');
      const list = await boxOf(page, '.sweep-grid-list');
      const main = await boxOf(page, '.sk-docked-main');
      // The stage is as high as its content (it was 110 px of 613 and lay over the list).
      expect(stage.over).toBeLessThanOrEqual(1);
      expect(stage.bottom).toBeLessThanOrEqual(list.top + 1);
      // The grid is as high as its rows, so the docked area scrolls, and the strip stays below it.
      expect(main.over).toBeGreaterThan(0);
      const dock = await boxOf(page, '.sk-chat-dock');
      expect(dock.top).toBeGreaterThanOrEqual(main.bottom - 1);
      expect(await page.locator('.sweep-grid').getAttribute('data-sk-fit-grow')).toBe('');
      expect((await probe(page)).fixedOverlaps).toEqual([]);
    });
  });
}

// A root with a height of its own below its box's is a size rule of the game's (K155); the fit judges the screen
// against its box. The guarantee is that the page fits and the box shows every part whole: no scrollbar, no text
// under the floor, nothing cut off by the box, over the window or over another part. (The probe still names the root
// itself as one that cuts its part, a finding for the game's own height: ../src/testing/probeClipped.ts.)
test.describe('a root with a height of its own below its box fits its box', () => {
  for (const size of [
    { width: 1280, height: 720 },
    { width: 1024, height: 600 },
    { width: 1278, height: 629 },
  ]) {
    test(`${String(size.width)}x${String(size.height)}: every part is whole in the box`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await openFitted(page, 'fitted&short');
      const seen = await page.evaluate(() => {
        const box = document.querySelector('.sweep-box') as HTMLElement;
        const root = document.querySelector('[data-testid="fitted"]') as HTMLElement;
        const page = document.scrollingElement ?? document.documentElement;
        const edge = box.getBoundingClientRect().bottom;
        // The lowest the parts reach, below the box's bottom edge (negative: inside it).
        const below = Math.max(
          ...[...root.children].map((c) => c.getBoundingClientRect().bottom - edge),
        );
        const small = [...document.body.querySelectorAll('*')].filter(
          (el) =>
            el.checkVisibility() &&
            [...el.childNodes].some(
              (n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim(),
            ) &&
            parseFloat(getComputedStyle(el).fontSize) < 14,
        ).length;
        return {
          mark: root.getAttribute('data-sk-fit'),
          pageOver: page.scrollHeight - page.clientHeight,
          boxOver: box.scrollHeight - box.clientHeight,
          below,
          small,
        };
      });
      expect(seen.mark).toBe('fit');
      expect(seen.pageOver).toBeLessThanOrEqual(0);
      expect(seen.boxOver).toBeLessThanOrEqual(0);
      expect(seen.below).toBeLessThanOrEqual(0);
      expect(seen.small).toBe(0);
      const found = await probe(page);
      expect({
        hScroll: found.hScroll,
        outside: found.outside,
        cut: found.cut,
        overlaps: found.overlaps,
        fixedOverlaps: found.fixedOverlaps,
      }).toEqual({ hScroll: false, outside: [], cut: [], overlaps: [], fixedOverlaps: [] });
    });
  }
});

test.describe('the probe', () => {
  test('names two fixed parts of a fitted root that overlap', async ({ page }) => {
    await page.setContent(
      '<main data-sk-fit-scale="1" style="position:relative;height:200px">' +
        '<header style="height:58px">head</header>' +
        '<section style="position:relative;top:-40px;height:100px">body</section></main>',
    );
    const seen = await probe(page);
    expect(seen.fixedOverlaps).toHaveLength(1);
    expect(seen.fixedOverlaps[0]).toContain('lies over');
  });

  test('waits for a list gliding to new places, and names no overlapping control', async ({
    page,
  }) => {
    await page.setContent(
      '<style>button{position:absolute;left:0;width:200px;height:44px;transition:transform 600ms linear}' +
        '#a{top:0}#b{top:50px}</style><button id="a">A</button><button id="b">B</button>',
    );
    // Swap the two rows: at the middle of the glide they lie over each other.
    await page.evaluate(() => {
      (document.getElementById('a') as HTMLElement).style.transform = 'translateY(50px)';
      (document.getElementById('b') as HTMLElement).style.transform = 'translateY(-50px)';
    });
    const seen = await probe(page);
    expect(seen.overlaps).toEqual([]);
    expect(seen.moving).toEqual([]);
  });
});

test.describe('no ResizeObserver notice after load', () => {
  for (const screen of ['fitted', 'fitted&fill', 'fitted-grid', 'bar', 'dock', 'list']) {
    test(screen, async ({ page }) => {
      await page.addInitScript(() => {
        (window as unknown as { skLoops: number }).skLoops = 0;
        window.addEventListener('error', (e) => {
          if (e.message.includes('ResizeObserver'))
            (window as unknown as { skLoops: number }).skLoops += 1;
        });
      });
      await page.goto(`/sweep/?screen=${screen}`);
      // Once the page holds still, as a fitted screen does after its second fitting: a notice that
      // comes from a loop would have come by then.
      await settled(page);
      await steady(page, () => page.evaluate(() => document.documentElement.scrollHeight));
      expect(await page.evaluate(() => (window as unknown as { skLoops: number }).skLoops)).toBe(0);
    });
  }
});
