/**
 * @file   showcase/testing.spec.ts
 * @brief  The testing entry on a real browser: the sweep passes the kit's own screens and finds
 *         each kind of fault on a broken one (v0.23.0, K66).
 *
 * Responsibility: `sweep` runs the kit's header screen and its bar-and-start-card screen
 *                 (./sweep/main.tsx) through the default walk (five window sizes at 100 % and 200 %
 *                 root font in light, two looks in dark), with axe, and finds nothing, the header's brand link among its
 *                 44 px targets (v0.28.0), which also leaves the header's height alone; on the
 *                 broken screen the probe names
 *                 the wide box, the cut text, the small button and the clipped fitted root, and
 *                 `sweep` fails with them; `captureLook` writes its four pictures. On stated pages
 *                 (since v0.42.0): a fitted screen with a visually hidden label stays at scale 1,
 *                 and a first line's ascent above its line box is no clip, while a real one is.
 *                 A kit button at 16 and 32 px root font is 44 px or more, grows only as far as
 *                 its words need and cuts none of them (since v0.42.1); the big button is 64 px or
 *                 more at both, never doubled by the root font (since v0.44.0).
 * Depends on:     @playwright/test, @axe-core/playwright, ../src/testing, ./screens
 * Source:         new in the kit.
 */
import { existsSync, readFileSync } from 'node:fs';

import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { wholeCount } from '../src/testing/probe.js';
import { axeFinder, captureLook, probe, setTheme, settle, sweep } from '../src/testing/index.js';
import { SCREENS, settled } from './screens.js';

const screenOf = (name: string) => ({
  name,
  open: async (page: Page) => {
    await page.goto(`/sweep/?screen=${name}`);
    await page.locator('#root > *').first().waitFor();
  },
});

for (const name of ['header', 'bar']) {
  test(`the sweep finds nothing on the kit's ${name} screen`, async ({ page }) => {
    // 5 sizes x 2 fonts in light and 2 looks in dark, each probed and checked by axe.
    test.setTimeout(180_000);
    const seen = await sweep(page, [screenOf(name)], { axe: axeFinder(AxeBuilder) });
    expect(seen).toBe(12);
  });
}

// The brand link's box (K29, v0.28.0): 44 px or more, in a header as high as without the rule.
for (const width of [1536, 375]) {
  for (const font of [16, 32]) {
    const at = `${String(width)} px, ${String(font)} px text`;
    test(`the brand link is 44 px high and the header no higher: ${at}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await screenOf('header').open(page);
      await page.addStyleTag({ content: `html { font-size: ${String(font)}px }` });
      await settled(page);
      const heights = () =>
        page.locator('.sk-header').evaluate((header) => ({
          link: header.querySelector('.sk-header-brand')?.getBoundingClientRect().height ?? 0,
          header: header.getBoundingClientRect().height,
        }));
      const now = await heights();
      expect(now.link).toBeGreaterThanOrEqual(44);
      await page.addStyleTag({
        content: '.sk-header-brand { min-height: 0; margin-block: 0; padding-block: 0 }',
      });
      await settled(page);
      expect(now.header).toBe((await heights()).header);
    });
  }
}

test('the probe names every kind of fault on the broken screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await screenOf('broken').open(page);
  const found = await probe(page);
  expect(found.hScroll).toBe(true);
  expect(found.outside.join()).toContain('[wide]');
  expect(found.cut.join()).toContain('[cut]');
  expect(found.smallTargets).toEqual(['[tiny] button.sweep-tiny "x" 20x20']);
  expect(found.clippedFits.join()).toContain('[clipped]');
});

test('the sweep fails on the broken screen', async ({ page }) => {
  const run = sweep(page, [screenOf('broken')], {
    axe: false,
    sizes: [{ width: 320, height: 568 }],
    themes: ['light'],
  });
  await expect(run).rejects.toThrow(/broken 320x568 32px light: clipped fitted root/);
});

test('the sweep counts the rows in sight and sets a screen up once', async ({ page }) => {
  let setUp = 0;
  const list = (least: number) => ({
    ...screenOf('list'),
    setup: () => {
      setUp += 1;
      return Promise.resolve();
    },
    floors: [{ selector: '.sweep-list li', least, decision: 'K116' }],
  });
  const looks = { axe: axeFinder(AxeBuilder), sizes: [{ width: 1280, height: 720 }], fonts: [16] };
  await expect(sweep(page, [list(5)], looks)).resolves.toBe(2);
  expect(setUp).toBe(1);
  await expect(sweep(page, [list(6)], looks)).rejects.toThrow(
    '.sweep-list li: 5 of at least 6 (K116)',
  );
});

test('with a held clock, setTheme and settle return, and CSS motion still ends', async ({
  page,
}) => {
  await page.clock.install();
  await screenOf('header').open(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await setTheme(page, 'dark');
  // A fade of the browser's own runs on while the page's clock stands. The time is taken before
  // it starts: a slow round trip must not count against the 600 ms it has run already.
  const start = Date.now();
  await page.evaluate(() => {
    document.body.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 600 });
  });
  await settle(page);
  expect(Date.now() - start).toBeGreaterThanOrEqual(600);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test('a sticky sign over the last row lowers the floor’s count by one', async ({ page }) => {
  await screenOf('list').open(page);
  const looks = { axe: false, sizes: [{ width: 1280, height: 720 }], fonts: [16] } as const;
  const rows = (least: number) => ({
    ...screenOf('list'),
    open: async (p: Page) => {
      await screenOf('list').open(p);
      if (sign !== '') await p.addStyleTag({ content: sign });
    },
    floors: [{ selector: '.sweep-list li', least, decision: 'K123' }],
  });
  // The sign takes no room (a negative margin) and covers the lower half of the fifth row.
  let sign = '';
  await expect(sweep(page, [rows(5)], looks)).resolves.toBe(2);
  for (const side of ['bottom', 'top']) {
    sign = `.sweep-list::${side === 'top' ? 'before' : 'after'} { content: "More below";
      display: block; position: sticky; ${side}: 0; height: 20px; margin-block-${
        side === 'top' ? 'end' : 'start'
      }: -20px; background: var(--sk-color-card); pointer-events: none; }`;
    await expect(sweep(page, [rows(4)], looks)).resolves.toBe(2);
    await expect(sweep(page, [rows(5)], looks)).rejects.toThrow('4 of at least 5 (K123)');
  }
});

test('a cover that takes no pointer covers, and a floor may ask for the first rows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await screenOf('list').open(page);
  // A layer over the second row that lets every click through.
  await page.evaluate(() => {
    const row = document.querySelectorAll('.sweep-list li')[1]?.getBoundingClientRect();
    const cover = document.createElement('div');
    cover.style.cssText = 'position: fixed; pointer-events: none; background: red';
    cover.style.top = `${String(row?.top)}px`;
    cover.style.left = `${String(row?.left)}px`;
    cover.style.width = `${String(row?.width)}px`;
    cover.style.height = `${String(row?.height)}px`;
    document.body.append(cover);
  });
  expect(await wholeCount(page, '.sweep-list li')).toBe(4);
  expect(await wholeCount(page, '.sweep-list li', true)).toBe(1);
});

// The shipped fit and the kit's own class, on a page of their own.
const shipped = (file: string): string =>
  readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// A built module as plain script text: the page has no server, so its import lines go and its
// exports with them (fit.js reads its parts from the modules listed below, v0.60.0).
const asOneScript = (file: string): string =>
  shipped(file)
    .replace(/^(import|export \{).*$/gm, '')
    .replace(/^export /gm, '');

// What dist/fit.js reads, in the order it needs: the scroll marks, the page's fit, the view's marks.
const FIT_MODULES = [
  'dist/react/scrollingMark.js',
  'dist/scrollFloor.js',
  'dist/refit.js',
  'dist/scrollMore.js',
  'dist/fitScroll.js',
  'dist/fitPage.js',
  'dist/viewMarks.js',
  'dist/fitMeasure.js',
  'dist/fitGrow.js',
  'dist/fitMemory.js',
  'dist/fitSettle.js',
  'dist/fitFollow.js',
  'dist/fit.js',
];

test('a visually hidden label keeps a fitting screen at scale 1', async ({ page }) => {
  await page.setContent(
    '<div id="box" style="height: 200px; overflow: hidden"><div id="root">' +
      '<div style="height: 160px">content<span class="sk-visually-hidden">' +
      'a label read aloud, far longer than its pixel of a box</span></div>' +
      '<span class="sk-visually-hidden">another beside the part</span></div></div>',
  );
  await page.addStyleTag({ content: shipped('css/shell.css') });
  await page.addScriptTag({
    type: 'module',
    content: `${FIT_MODULES.map(asOneScript).join('\n')}
window.fitted = settle(root, box, 0.6);`,
  });
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { fitted?: number }).fitted))
    .toBe(1);
});

test('a first line’s ascent is no clip of a fitted root, content past it is', async ({ page }) => {
  const root = (heading: string): string =>
    '<section data-sk-fit-scale="1" style="overflow: hidden; width: 300px">' +
    `<h1 style="margin: 0; font-size: 48px; line-height: 0.8; ${heading}">ÅÉ tall</h1><div style="height: 40px"></div></section>`;
  await page.setContent(root(''));
  // The text's own box does stand above the root here.
  const rise = await page.locator('h1').evaluate((h1) => {
    const range = document.createRange();
    range.selectNodeContents(h1);
    return h1.getBoundingClientRect().top - (range.getClientRects()[0]?.top ?? 0);
  });
  expect(rise).toBeGreaterThan(1.5);
  expect((await probe(page)).clippedFits).toEqual([]);
  await page.setContent(root('position: relative; top: -12px'));
  expect((await probe(page)).clippedFits).toHaveLength(1);
});

// A kit button and a game's own sized by the floor, in a column too narrow for two words at
// large text.
for (const font of [16, 32]) {
  test(`buttons hold their words at ${String(font)} px, 44 px at least`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(
      '<div style="display: grid; justify-items: start; gap: 8px; width: 190px">' +
        '<button type="button" class="sk-btn">Go</button>' +
        '<button type="button" class="sk-btn">Leave match</button>' +
        '<button type="button" class="own">OK</button>' +
        '<button type="button" class="sk-theme-toggle" aria-label="Theme">T</button>' +
        '<button type="button" class="sk-btn sk-btn--big">Go</button></div>',
    );
    for (const file of ['tokens', 'fit', 'shell', 'components']) {
      await page.addStyleTag({ content: shipped(`css/${file}.css`) });
    }
    await page.addStyleTag({
      content:
        `html { font-size: ${String(font)}px; } body { margin: 0; }` +
        '.own { min-height: var(--sk-floor-target); padding: 0; font: inherit; }',
    });
    const heights = await page
      .locator('button')
      .evaluateAll((all) => all.map((b) => b.getBoundingClientRect().height));
    for (const high of heights) expect(high).toBeGreaterThanOrEqual(44);
    const [short = 0, two = 0, own = 0, , big = 0] = heights;
    // The big button: 64 px at least, and a short label does not double it with the root font.
    expect(big).toBeGreaterThanOrEqual(64);
    expect(big).toBeLessThan(80);
    // A short word asks for no more than its line: nothing like twice the target.
    expect(short).toBeLessThan(60);
    expect(own).toBeLessThan(60);
    // The two words stand on two lines at large text, and the button grows to hold them.
    if (font === 32) expect(two).toBeGreaterThan(short + 20);
    const cut = await page
      .locator('button')
      .evaluateAll(
        (all) =>
          all.filter(
            (b) => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1,
          ).length,
      );
    expect(cut).toBe(0);
    expect((await probe(page)).cut).toEqual([]);
  });
}

test('captureLook writes both sizes in both themes', async ({ page }) => {
  await screenOf('header').open(page);
  await captureLook(page, SCREENS, 'sweep-header');
  for (const look of ['desktop-light', 'desktop-dark', 'phone-light', 'phone-dark']) {
    expect(existsSync(`${SCREENS}sweep-header-${look}.jpg`), look).toBe(true);
  }
});
