/**
 * @file   showcase/dockFoot.spec.ts
 * @brief  A list's foot shadow shows only inside the visible part of its box, never over the docked chat (K294, KF-20).
 *
 * Responsibility: on `?screen=dock-foot`, a list in the docked screen's scrolling main column whose foot lies 12 px below
 *                 the column (over the chat's top) has no shadow over the chat at device scales 1, 1.5 and 2.625: the
 *                 chat's top band is the same with the shadow switched off. The shadow was `position: fixed`, so no
 *                 scrolling ancestor clipped it, and it lay in the column's own layer, over the static chat. A list
 *                 that ends inside the column, with rows below its foot, still has its shadow at its foot.
 * Source:         new in the kit (v0.68.0).
 */
import { expect, test } from './csp.js';
import { pixels } from './ownHeldShared.js';

for (const scale of [1, 1.5, 2.625]) {
  test.describe(`the foot shadow beside the docked chat at device scale ${String(scale)}`, () => {
    test.use({ deviceScaleFactor: scale });
    test.describe.configure({ timeout: 90000 });

    test('does not lie over the chat, and lies at the foot of a list that ends inside the column', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 630 });
      await page.goto('/?screen=dock-foot');
      const at = await page.evaluate(() => {
        const dock = (
          document.querySelector('.sk-chat-dock') as HTMLElement
        ).getBoundingClientRect();
        const reach = document.getElementById('reach') as HTMLElement;
        // The list's foot lies 12 px under the column, in the chat's top.
        reach.style.height = `${String(dock.top + 12 - reach.getBoundingClientRect().top)}px`;
        const r = reach.getBoundingClientRect();
        const inside = (document.getElementById('inside') as HTMLElement).getBoundingClientRect();
        return {
          dockTop: dock.top,
          left: r.left,
          width: r.width,
          insideBottom: inside.bottom,
          insideLeft: inside.left,
        };
      });
      const band = (top: number, from: number, to: number): [number, number][] => {
        const out: [number, number][] = [];
        for (let y = from; y <= to; y += 2)
          for (let x = 10; x < 290; x += 18)
            out.push([Math.round((top + x) * scale), Math.round(y * scale)]);
        return out;
      };
      // The chat's top band, 22 px (the shadow's height) from the column's edge, under the list's columns.
      const over = band(at.left, at.dockTop + 1, at.dockTop + 21);
      const foot = band(at.insideLeft, at.insideBottom - 20, at.insideBottom - 2);
      const withShadow = [...(await pixels(page, over)), ...(await pixels(page, foot))];
      await page.addStyleTag({
        content: '#reach::after, #inside::after { display: none !important; }',
      });
      const without = [...(await pixels(page, over)), ...(await pixels(page, foot))];
      const same = (a: number[], b: number[]): boolean =>
        a.every((v, k) => Math.abs(v - (b[k] as number)) <= 1);
      const chat = withShadow
        .slice(0, over.length)
        .filter((px, i) => !same(px, without[i] as number[]));
      expect(chat.length, 'the chat’s top band is the same with the shadow off').toBe(0);
      const inFoot = withShadow
        .slice(over.length)
        .filter((px, i) => !same(px, without[over.length + i] as number[]));
      expect(
        inFoot.length,
        'the shadow of a list that ends inside the column is at its foot',
      ).toBeGreaterThan(0);
    });
  });
}
