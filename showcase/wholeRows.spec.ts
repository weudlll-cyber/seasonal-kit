/**
 * @file   showcase/wholeRows.spec.ts
 * @brief  Whole rows in scrolling boxes, in a real browser (v0.62.0, K173, BACKLOG 156).
 *
 * Responsibility: on ./WholeRowsScreen at several windows: above the strip no row is cut at rest, and a wheel
 *                 step down to the end and back up is not answered (the box keeps its position and height,
 *                 v0.66.8); the boxes keep the outer height and the screen the fit
 *                 scale they have without the helper; no "ResizeObserver loop" notice; and the box is still cut
 *                 right after the window changes size.
 * Depends on:     @playwright/test, ./screens
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { settled } from './screens.js';

const BOXES = ['even', 'mixed', 'cards', 'grouped', 'table'] as const;
const WINDOWS = [
  { width: 1280, height: 630 },
  { width: 800, height: 420 },
  { width: 1024, height: 600 },
] as const;

async function open(page: Page, whole: boolean): Promise<void> {
  await page.goto(`/?theme=light&screen=whole-rows&whole=${whole ? '1' : '0'}`);
  await settled(page);
  await rest(page);
}

// Two frames: the helper writes in one, the browser lays out in the next.
const rest = (page: Page): Promise<void> =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        setTimeout(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              done();
            });
          });
        }, 250);
      }),
  );

// The px of cut rows showing in a box: above the strip, under a sticky head.
const cutPx = (page: Page, id: string): Promise<number> =>
  page.locator(`#${id}`).evaluate((box) => {
    const head = box.querySelector('thead th');
    const inner = box.getBoundingClientRect().top + box.clientTop;
    const top = head === null ? inner : head.getBoundingClientRect().bottom;
    const foot = inner + box.clientHeight;
    let cut = 0;
    for (const row of box.querySelectorAll('li, tbody tr, h3')) {
      const r = row.getBoundingClientRect();
      for (const line of [top, foot]) {
        if (r.top < line - 1 && r.bottom > line + 1) {
          cut = Math.max(cut, line === top ? r.bottom - line : line - r.top);
        }
      }
    }
    return Math.round(cut);
  });

// The wheel over the box's middle, in steps, to the end and back: lists every change the box
// makes of its own after a step (v0.66.8: a list stays where the user left it).
async function wheel(page: Page, id: string, by: number): Promise<string[]> {
  const found: string[] = [];
  const at = await page.locator(`#${id}`).boundingBox();
  if (at === null) return [`${id}: no box`];
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 3);
  const state = (): Promise<string> =>
    page
      .locator(`#${id}`)
      .evaluate((box) => `${String(box.scrollTop)}/${String(box.clientHeight)}`);
  for (let step = 0; step < 60; step += 1) {
    const before = await state();
    await page.mouse.wheel(0, by);
    await page.waitForTimeout(120);
    const moved = await state();
    if (moved === before) break;
    await rest(page);
    const later = await state();
    if (later !== moved) found.push(`${id} step ${String(step)}: ${moved} then ${later}`);
  }
  return found;
}

// Each box's height as the layout gives it (with its cut added back), and the fit scale.
const sizes = (page: Page): Promise<{ boxes: number[]; scale: string | null }> =>
  page.evaluate((ids) => {
    const boxes = ids.map((id) => {
      const box = document.getElementById(id);
      const cut = parseFloat(box?.style.getPropertyValue('--sk-scroll-cut') ?? '') || 0;
      return Math.round((box?.getBoundingClientRect().height ?? 0) + cut);
    });
    const root = document.querySelector('[data-testid="fitted"]');
    return { boxes, scale: root?.getAttribute('data-sk-fit-scale') ?? null };
  }, BOXES);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const seen = window as unknown as { loops: number };
    seen.loops = 0;
    window.addEventListener('error', (event) => {
      if (event.message.includes('ResizeObserver')) seen.loops += 1;
    });
  });
});

for (const size of WINDOWS) {
  const name = `${String(size.width)} x ${String(size.height)}`;

  test(`no row is cut at rest, and a wheel step is not answered, at ${name}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(size);
    await open(page, true);
    const found: string[] = [];
    for (const id of BOXES) {
      const atRest = await cutPx(page, id);
      if (atRest !== 0) found.push(`${id} at rest: ${String(atRest)} px`);
      found.push(...(await wheel(page, id, 37)));
      found.push(...(await wheel(page, id, -53)));
    }
    expect(found).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { loops: number }).loops)).toBe(0);
  });

  test(`boxes and fit scale are as without the helper at ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await open(page, false);
    const before = await sizes(page);
    await open(page, true);
    expect(await sizes(page)).toEqual(before);
  });
}

// A ranking's moved rows rise into place (Bingo's `look-rise`): the rows change while they are
// still under way, and nothing calls the helper again when they arrive.
test('rows that are still rising are cut where they will lie', async ({ page }) => {
  // 30 rows in 420 px: the box scrolls.
  await page.setViewportSize({ width: 1280, height: 420 });
  await open(page, true);
  await expect(page.locator('#even')).toHaveAttribute('data-sk-scrolls', 'true');
  await page.addStyleTag({
    content: '@keyframes rise { from { transform: translateY(9px) } to { transform: none } }',
  });
  await page.locator('#even').evaluate((box) => {
    for (const row of box.querySelectorAll('li')) {
      row.style.animation = 'rise 0.6s linear';
      row.append('.');
    }
  });
  await page.waitForTimeout(900);
  expect(await cutPx(page, 'even')).toBe(0);
});

// A fitted screen gives boxes heights with fractions; `clientHeight` and `offsetHeight` round them.
test('a box of a fractional height is cut to the pixel', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await open(page, true);
  const worst = await page.locator('#even').evaluate(async (box) => {
    const frames = (): Promise<void> =>
      new Promise((done) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            done();
          });
        });
      });
    let most = 0;
    box.style.flex = 'none';
    for (let height = 200; height < 225; height += 1.3) {
      box.style.height = `${String(height)}px`;
      await new Promise((done) => setTimeout(done, 60));
      await frames();
      const style = getComputedStyle(box);
      const foot = box.getBoundingClientRect().bottom - parseFloat(style.borderBottomWidth);
      for (const row of box.querySelectorAll('li')) {
        const r = row.getBoundingClientRect();
        if (r.top < foot && r.bottom > foot)
          most = Math.max(most, Math.min(r.bottom - foot, foot - r.top));
      }
    }
    return most;
  });
  // The cut follows the box to half a px (src/wholeRows.ts `setCut`) and is written into a border width,
  // which a browser snaps down to a whole device px: Firefox shows up to 1.2 px of a row at the foot where
  // Chromium and WebKit stay under 0.75 (K186; seen 0.8 on the owner's PC and 1.2 on CI's Linux).
  expect(worst).toBeLessThan(browserName === 'firefox' ? 1.5 : 0.75);
});

// The px of a row that fits the room below the sticky head, yet shows only in part. The viewer's
// own row, stuck under the head or at the foot, covers what passes beneath it (at the foot: the rows from its
// top down, whose end lies past the foot and is not seen; its cell has `top` and `bottom` both).
const partly = (page: Page): Promise<number> =>
  page.locator('#panel').evaluate((box) => {
    const room = (): { top: number; foot: number; own: Element | null } => {
      const style = getComputedStyle(box);
      const outer = box.getBoundingClientRect();
      const inner = outer.top + parseFloat(style.borderTopWidth);
      const foot = outer.bottom - parseFloat(style.borderBottomWidth);
      const head = box.querySelector('thead')?.getBoundingClientRect() ?? null;
      const top = head !== null && head.top <= inner + 1 ? Math.max(inner, head.bottom) : inner;
      const cell = box.querySelector('[data-own] td');
      const own = cell?.getBoundingClientRect() ?? null;
      if (own === null || own.top > top + 1 || own.bottom <= top) {
        return { top, foot, own: null };
      }
      return { top: own.bottom, foot, own: cell?.parentElement ?? null };
    };
    const { top, foot, own } = room();
    const stuck = box.querySelector('[data-own] td')?.getBoundingClientRect();
    const low = stuck !== undefined && stuck.bottom >= foot - 1 ? stuck.top : Infinity;
    const under = (r: DOMRect): number => (r.top < top - 1 && r.bottom > top + 1 ? top - r.top : 0);
    const missing = (r: DOMRect): number => {
      // The stop point: a row higher than the room is left to be scrolled through.
      if (r.height > foot - top) return 0;
      // A row that starts at or under the own row at the foot is covered by it.
      if (r.top >= low - 1) return Math.max(0, under(r));
      return Math.max(r.top < foot - 1 && r.bottom > foot + 1 ? r.bottom - foot : 0, under(r));
    };
    const rows = [...box.querySelectorAll('tbody tr, li')].filter((row) => row !== own);
    return Math.round(Math.max(0, ...rows.map((row) => missing(row.getBoundingClientRect()))));
  });

test('a small panel of a table and cards shows whole rows when it is laid out', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1280, height: 630 });
  await open(page, true);
  const found: string[] = [];
  for (const room of [90, 106, 115, 135]) {
    await page.locator('#panel').evaluate((box, height) => {
      box.style.flex = 'none';
      box.style.height = `${String(height)}px`;
      box.scrollTop = 0;
    }, room);
    await rest(page);
    // At 90 px the viewer's own row, stuck at the foot, leaves no whole row to show: the stop point
    // (K172) cuts nothing there, and a row under the own row is not a cut one.
    const cut = room === 90 ? 0 : await partly(page);
    if (cut !== 0) found.push(`room ${String(room)}: ${String(cut)}`);
    // A wheel step then leaves the panel where it is (v0.66.8).
    found.push(...(await wheel(page, 'panel', 23)));
  }
  expect(found).toEqual([]);
});

// A game's head that grows with the scroll position, as Mini Games pins the viewer's row in it. The
// browser's scroll anchoring answers each change by moving the box, and the helper moved it back.
test('a head that changes with the scroll does not set the box jumping', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await open(page, true);
  const panel = page.locator('#panel');
  await panel.evaluate((box) => {
    box.style.flex = 'none';
    box.style.height = '135px';
    const head = box.querySelector('thead');
    head?.insertAdjacentHTML('beforeend', '<tr id="copy" hidden><th></th></tr>');
    const cell = box.querySelector<HTMLElement>('#copy th');
    if (cell !== null) cell.style.height = '42px';
    box.addEventListener('scroll', () => {
      requestAnimationFrame(() => {
        const copy = box.querySelector<HTMLElement>('#copy');
        if (copy !== null) copy.hidden = box.scrollTop >= 90;
      });
    });
  });
  await rest(page);
  let most = 0;
  for (let at = 140; at >= 40; at -= 7) {
    const moves = await panel.evaluate(async (box, to) => {
      let count = 0;
      const moved = (): void => {
        count += 1;
      };
      box.addEventListener('scroll', moved);
      box.scrollTop = to;
      await new Promise((done) => setTimeout(done, 500));
      box.removeEventListener('scroll', moved);
      return count;
    }, at);
    most = Math.max(most, moves);
  }
  // The scroll itself, the helper's step to a whole row, and one more where the head grew under it.
  // Without the fix the box moved some 60 times a second and never rested.
  expect(most).toBeLessThanOrEqual(3);
});

test('the boxes are cut again after the window changes size', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 630 });
  await open(page, true);
  await page.setViewportSize({ width: 1280, height: 500 });
  await rest(page);
  for (const id of BOXES) expect([id, await cutPx(page, id)]).toEqual([id, 0]);
});
