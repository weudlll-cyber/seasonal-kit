/**
 * @file   showcase/crash.spec.ts
 * @brief  The crash screen is whole, readable and reachable in every window, font and theme (K299).
 *
 * Responsibility: on `?screen=crash`, in 1279 x 663 and 1280 x 630 at 1.5 and 412 x 915 at 2.625, light and dark, at
 *                 the browser's font and at 200 %: the alert, its heading, its sentence (a long one too, and with a
 *                 foot) and its button lie inside the window's width, the page does not scroll sideways, the text is not
 *                 under 14 px, the button is at least 44 px and can be reached (the page scrolls where the large font
 *                 makes it taller than the window), and pressing it does what `onReload` says. Through `CrashBoundary` a
 *                 page that throws shows the same screen. With `SK_CRASH_SHOTS=<folder>` the spec writes its pictures
 *                 there (the author looks at them).
 * Source:         new in the kit (K299).
 */
import { expect, test } from './csp.js';
import { settled } from './screens.js';

const WINDOWS = [
  { name: '1279x663', width: 1279, height: 663, scale: 1.5 },
  { name: '1280x630', width: 1280, height: 630, scale: 1.5 },
  { name: '412x915', width: 412, height: 915, scale: 2.625 },
] as const;

for (const win of WINDOWS) {
  for (const theme of ['light', 'dark'] as const) {
    for (const font of [16, 32] as const) {
      test.describe(`the crash screen at ${win.name} at ${String(win.scale)}, ${theme}, ${String(font * 6.25)} % font`, () => {
        test.use({ deviceScaleFactor: win.scale });

        test('is whole, readable and reachable, and its button does what onReload says', async ({
          page,
        }) => {
          await page.setViewportSize({ width: win.width, height: win.height });
          await page.goto(`/?screen=crash&theme=${theme}&message=long&foot=1`);
          await page.addStyleTag({ content: `html { font-size: ${String(font)}px; }` });
          await settled(page);
          const found = await page.evaluate(() => {
            const alert = document.querySelector('[role="alert"]') as HTMLElement;
            const inView = (el: Element): boolean => {
              const r = el.getBoundingClientRect();
              return r.left >= 0 && r.right <= document.documentElement.clientWidth + 0.5;
            };
            const parts = [...alert.querySelectorAll('h1, p, button, .sk-crash-foot')];
            const button = alert.querySelector('button') as HTMLElement;
            return {
              shown: document.documentElement.getAttribute('data-theme'),
              wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              outside: parts.filter((p) => !inView(p)).map((p) => p.tagName),
              smallest: Math.min(
                ...parts.map((p) => Number.parseFloat(getComputedStyle(p).fontSize)),
              ),
              button: button.getBoundingClientRect().height,
              alertTop: alert.getBoundingClientRect().top,
            };
          });
          expect(found.shown, 'the page shows the theme asked for').toBe(theme);
          expect(found.wide, 'the page does not scroll sideways').toBeLessThanOrEqual(0);
          expect(found.outside, 'every part lies inside the window’s width').toEqual([]);
          expect(found.smallest, 'no text under the 14 px floor').toBeGreaterThanOrEqual(14);
          expect(found.button, 'the button is at least 44 px high').toBeGreaterThanOrEqual(44);
          const shots = process.env['SK_CRASH_SHOTS'];
          if (shots !== undefined && shots !== '') {
            await page.screenshot({
              path: `${shots}/crash-${win.name}-${String(win.scale)}-${theme}-${String(font * 6.25)}.png`,
            });
          }
          const button = page.getByRole('button', { name: 'Reload' });
          await button.scrollIntoViewIfNeeded();
          await expect(button).toBeInViewport();
          await button.click();
          await expect(page.getByTestId('crash-host')).toHaveAttribute('data-reloads', '1');
        });
      });
    }
  }
}

test('a page that throws below CrashBoundary shows the screen and its button', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto('/?screen=crash&throws=1');
  await expect(page.getByRole('alert')).toContainText('Something went wrong');
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
});
