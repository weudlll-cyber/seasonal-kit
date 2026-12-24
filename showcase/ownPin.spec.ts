/**
 * @file   showcase/ownPin.spec.ts
 * @brief  The viewer's pinned row in a real browser (BACKLOG 157).
 *
 * Responsibility: on ./OwnPinScreen: the copy shows while the viewer's row is out of sight and not while it
 *                 shows, never both; in a scroll box around it too, and against a game's rule for its rows; at a
 *                 display scale of 1.5 no row shows in a pixel between the copy and the box's edge (v0.66.5).
 * Depends on:     @playwright/test, ../src/testing/png, ./screens
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { decodePng } from '../src/testing/png.js';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const SCALE = 1.5;

test('the copy stands only while the viewer’s row is out of sight', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const list = page.locator('#list');
  // The box around the lists says nothing about the copy (v0.65.2): it shows though that box has no answer.
  const read = () =>
    list.evaluate((box) => {
      const view = box.getBoundingClientRect();
      const own = box.querySelector('li[data-sk-own]')?.getBoundingClientRect();
      const copy = box.querySelector('[data-sk-own-pin]')?.getBoundingClientRect();
      return {
        seen: box.getAttribute('data-sk-own-seen'),
        copy: (copy?.height ?? 0) > 0,
        row: (own?.top ?? 0) >= view.top - 1 && (own?.bottom ?? 0) <= view.bottom + 1,
      };
    });
  const at = async (row: number) => {
    await list.evaluate((box, i) => {
      const rows = box.querySelectorAll('li');
      box.scrollTop = (rows[i] as HTMLElement).offsetTop - (rows[0] as HTMLElement).offsetTop;
    }, row);
    await page.waitForTimeout(300);
    return read();
  };
  for (const [row, seen] of [
    [0, false],
    [10, true],
    [20, false],
    [0, false],
  ] as const) {
    const now = await at(row);
    expect([now.seen, now.copy]).toEqual([String(seen), !seen]);
    expect(now.copy && now.row).toBe(false);
  }
});

test('a row partly under the copy stays visible above it, and the copy’s ground is opaque (v0.67.6, K249)', async ({
  page,
}) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const list = page.locator('#list');
  let partly = 0;
  for (const row of [0, 3, 7, 12, 20]) {
    await list.evaluate((box, i) => {
      const rows = box.querySelectorAll('li');
      box.scrollTop = (rows[i] as HTMLElement).offsetTop - (rows[0] as HTMLElement).offsetTop;
    }, row);
    await page.waitForTimeout(300);
    const read = await list.evaluate((box) => {
      const pin = box.querySelector('[data-sk-own-pin][data-sk-own-shown]');
      if (pin === null) return null;
      const copy = pin.getBoundingClientRect();
      const rows = [...box.querySelectorAll('li:not([data-sk-own-pin])')];
      const cut = rows.filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top < copy.top - 1 && r.bottom > copy.top + 1;
      });
      return {
        cut: cut.length,
        // The part above the copy is not hidden by the kit.
        hidden: cut.filter((el) => getComputedStyle(el).visibility === 'hidden').length,
        opaque: getComputedStyle(pin).backgroundColor.startsWith('rgb('),
      };
    });
    if (read === null) continue;
    partly += read.cut;
    expect([read.hidden, read.opaque]).toEqual([0, true]);
  }
  // The copy cut a row at some scroll, so the check was made against one.
  expect(partly).toBeGreaterThan(0);
});

test('a game’s rule for its rows does not move the copy out of its place', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await page.addStyleTag({
    content: '.ranks li { position: relative; z-index: 1; background: rgba(0, 0, 0, 0.1); }',
  });
  await settled(page);
  const copy = page.locator('#ranks > [data-sk-own-pin]');
  await expect(copy).toBeVisible();
  // Opaque: a see-through copy would let the row under it read through.
  await expect(copy).toHaveCSS('background-color', /^rgb\(/);
  // The copy stands at the list's foot, its own strip aside.
  const gap = await copy.evaluate((pin) => {
    const box = pin.parentElement as HTMLElement;
    return box.getBoundingClientRect().bottom - pin.getBoundingClientRect().bottom;
  });
  expect(gap).toBeGreaterThanOrEqual(-1);
  expect(gap).toBeLessThan(40);
});

test('a table’s copy, a row of it, stands below the pinned head (v0.66.2)', async ({ page }) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const box = page.locator('#table');
  const copy = box.locator('[data-sk-own-pin]');
  await expect(copy).toBeVisible();
  await box.evaluate((el) => (el.scrollTop = 200));
  // The copy follows the scroll in its own time (a frame or two on a busy machine): poll, do not read once.
  await expect
    .poll(() =>
      box.evaluate((el) => {
        const head = el.querySelector('thead')?.getBoundingClientRect();
        const pin = el.querySelector('[data-sk-own-pin]')?.getBoundingClientRect();
        return Math.abs((pin?.top ?? 0) - (head?.bottom ?? 0)) <= 1;
      }),
    )
    .toBe(true);
  // The row in its place: the copy goes.
  await box.evaluate((el) => {
    const own = el.querySelector<HTMLElement>('tr[data-sk-own]') as HTMLElement;
    el.scrollTop = own.offsetTop - 60;
  });
  await expect(copy).toBeHidden();
});

// A game's own shadow on the viewer's row (Bingo's accent bar) is `--sk-own-pin-shadow` on the row: the copy shows
// it in front of the kit's edge cover, where a game's `box-shadow` is replaced by the cover (v0.66.6, BACKLOG 178).
test('the copy keeps the game’s own shadow, from its token, beside the edge cover (v0.66.6)', async ({
  page,
}) => {
  await page.goto('/?theme=light&screen=own-pin');
  await page.addStyleTag({
    content:
      '#ranks > [data-sk-own-pin] { --sk-own-pin-shadow: inset 3px 0 0 rgb(200, 0, 0); box-shadow: 0 0 9px rgb(0, 0, 200); }' +
      ' #list [data-sk-own-pin] { box-shadow: 0 0 9px rgb(0, 0, 200); }',
  });
  await settled(page);
  const shadow = (selector: string) =>
    page.locator(selector).evaluate((pin) => getComputedStyle(pin).boxShadow);
  const game = await shadow('#ranks > [data-sk-own-pin]');
  // Both, the game's first; the game's own `box-shadow` stays beaten by the cover.
  expect(game).toMatch(
    /^rgb\(200, 0, 0\) 3px 0px 0px 0px inset, rgb\(\d+, \d+, \d+\) 0px 4px 0px 0px$/,
  );
  expect(game).not.toContain('rgb(0, 0, 200)');
  // A copy without the token has the cover alone, as before (a zero, see-through shadow stands in the list).
  const plain = await shadow('#list [data-sk-own-pin]');
  expect(plain).toMatch(/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px, rgb\(/);
  expect(plain).not.toContain('rgb(0, 0, 200)');
});

// What the rows show at a scroll box's edge where its copy is held, in the device pixels just inside the
// clip: the same state twice, once as it is and once with the rows hidden. A difference is a row showing
// where the copy's ground should be (v0.66.5).
async function rowsShowAtEdge(page: Page, id: 'ranks' | 'list', fraction: number): Promise<number> {
  const sheet = (css: string) =>
    page.evaluate((c) => {
      const s = new CSSStyleSheet();
      s.replaceSync(c);
      document.adoptedStyleSheets = [s];
    }, css);
  // Rows in a flat red, so a pixel of one cannot be taken for the ground.
  const ROWS = '#ranks li:not([data-sk-own-pin]), #list li';
  await page.evaluate(
    ([box, f]) => {
      const el = document.getElementById(box) as HTMLElement;
      el.style.marginTop = `${String((box === 'list' ? 40 : 0) + 0.05 * f)}px`;
      el.style.height = `${String(120 + 0.07 * f)}px`;
      if (box === 'list') el.scrollTop = 40;
      el.scrollIntoView({ block: 'center' });
    },
    [id, fraction] as const,
  );
  await sheet(`${ROWS} { background: #c00; color: #fff; }`);
  await page.waitForTimeout(80);
  const g = await page.evaluate((box) => {
    const el = document.getElementById(box) as HTMLElement;
    const pin = el.querySelector('[data-sk-own-pin]') as HTMLElement;
    const p = pin.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {
      left: p.left,
      right: p.right,
      edge:
        box === 'ranks'
          ? // The bottom copy stands above the sign (v0.67.0).
            b.bottom -
            parseFloat(cs.borderBottomWidth) -
            parseFloat(cs.getPropertyValue('--sk-scroll-fade-height'))
          : b.top + parseFloat(cs.borderTopWidth),
    };
  }, id);
  const shown = decodePng(await page.screenshot());
  await sheet(`${ROWS} { visibility: hidden !important; }`);
  await page.waitForTimeout(40);
  const bare = decodePng(await page.screenshot());
  const at = Math.round(g.edge * SCALE);
  let differing = 0;
  for (let y = at - 3; y <= at + 2; y += 1) {
    for (let x = Math.round(g.left * SCALE); x < Math.round(g.right * SCALE); x += 1) {
      const i = (y * shown.width + x) * 4;
      const off = [0, 1, 2].reduce(
        (n, c) => n + Math.abs((shown.data[i + c] ?? 0) - (bare.data[i + c] ?? 0)),
        0,
      );
      if (off > 6) differing += 1;
    }
  }
  return differing;
}

// A list's least height does not depend on whether the copy shows at the moment it is read (v0.66.7, K203): it stood
// at two heights, one with the copy on show and the rows pushed down by it, and the fit read whichever it caught.
test('a list’s least height is the same with the copy on show and without (v0.66.7)', async ({
  page,
}) => {
  await page.goto('/?theme=light&screen=own-pin');
  await settled(page);
  const list = page.locator('#list');
  const size = page.viewportSize() as { width: number; height: number };
  const least = async (top: number, wide: number) => {
    // The own row's place (row 15) or the head: the copy is on show at the head, away at the row.
    await list.evaluate((box, to) => {
      const own = box.querySelector<HTMLElement>('li[data-sk-own]') as HTMLElement;
      box.scrollTop = to < 0 ? own.offsetTop - 60 : to;
    }, top);
    // A resize makes the list measure again, in the next frame.
    await page.setViewportSize({ width: size.width + wide, height: size.height });
    await page.waitForTimeout(400);
    return list.evaluate((box) => ({
      min: Math.round(parseFloat(getComputedStyle(box).minHeight)),
      copy: box.querySelector('[data-sk-own-pin]')?.hasAttribute('data-sk-own-shown') ?? false,
    }));
  };
  const withCopy = await least(0, 1);
  const without = await least(-1, 2);
  expect([withCopy.copy, without.copy]).toEqual([true, false]);
  expect(withCopy.min).toBeGreaterThan(0);
  expect(without.min).toBe(withCopy.min);
});

test.describe('at a display scale of 1.5 (v0.66.3, v0.66.5)', () => {
  test.use({ viewport: { width: 1279, height: 663 }, deviceScaleFactor: SCALE });

  test('no row shows between the copy and the box’s edge, at the fractions that showed one', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.goto('/?theme=light&screen=own-pin');
    await settled(page);
    const found: string[] = [];
    // Bottom copy (a list that is itself the box) and top copy; the fractions are the ones where the copy
    // ended a screen pixel short of the edge before v0.66.5.
    for (const id of ['ranks', 'list'] as const) {
      for (const f of [4, 5, 6, 7, 10, 13, 16, 19]) {
        // A few differing pixels are text fringes inside the copy; a row is a whole line of them.
        if ((await rowsShowAtEdge(page, id, f)) > 100) found.push(`${id} ${String(f)}`);
      }
    }
    expect(found).toEqual([]);
  });
});
