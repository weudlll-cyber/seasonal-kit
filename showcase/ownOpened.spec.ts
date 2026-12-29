/**
 * @file   showcase/ownOpened.spec.ts
 * @brief  The own row held at an edge of a scroller that is not its kit box is marked and plated (v0.68.0, K302, KF-26).
 *
 * Responsibility: on `?screen=own-opened` with the page marked the phone view, the kit opens the list's scroll box
 *                 (`overflow: visible`, every row shown), so the box never scrolls; the row is held (`position: sticky`)
 *                 against the scroller around it, a container of a game's own or the docked main. At a handful of scroll
 *                 positions (a quarter px apart, so the row lies at other fractions of a device pixel) it is held at the
 *                 foot and at the head, at the six device scales of the games, in a window of 412 x 915 (the phone). The
 *                 kit marks it `data-sk-own-held` (the edge), and what lies in the gap to the scroller's edge and in the
 *                 row's rounded corners is the list's ground, not the rows beside it (red): the next row's rank digit
 *                 showed under the held row's corner (Mini Games' Guess The Number ranking, 412 x 915 at 2.625).
 * Source:         new in the kit (v0.68.0).
 */
import type { Page } from '@playwright/test';

import { expect, test } from './csp.js';
import { pixels, SCALES } from './ownHeldShared.js';

// How far (levels per channel) a pixel of the gap or a corner may lie from the ground: the rows beside it are red and blue.
const GROUND_LEVELS = 3;

// Scroll positions, a quarter px apart in kind: the row's own place is 320 down, 24 high, in a scroller 150 high. Held at
// the foot while its place lies past it (s up to 197), with the row above under its top corners (from 150) and the row
// below inside the gap (from 194); held at the head from 317, the row above inside the gap until 320.
const AT = {
  bottom: [150.5, 170.25, 190.5, 195.75],
  top: [317.5, 318.25, 319.5, 320.75],
};

interface Held {
  readonly mark: string | null;
  readonly left: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
  readonly edgeTop: number;
  readonly edgeBottom: number;
  readonly ground: readonly number[];
}

async function holdAt(page: Page, scroll: number): Promise<Held> {
  return page.evaluate(async (s) => {
    const scroller = document.getElementById('own-scroller') as HTMLElement;
    scroller.scrollTop = s;
    // The kit's mark follows the scroll by an event, the numbers it sets by the frame after.
    for (let i = 0; i < 3; i += 1)
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const row = document.getElementById('opened-5') as HTMLElement;
    // The list's ground as the browser draws it (an opaque colour), read from a probe that has it for a background.
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--sk-list-ground)';
    scroller.append(probe);
    const ground = (getComputedStyle(probe).backgroundColor.match(/[\d.]+/g) ?? [])
      .slice(0, 3)
      .map(Number);
    probe.remove();
    const r = row.getBoundingClientRect();
    const b = scroller.getBoundingClientRect();
    return {
      mark: row.getAttribute('data-sk-own-held'),
      left: r.left,
      width: r.width,
      top: r.top,
      bottom: r.bottom,
      edgeTop: b.top + scroller.clientTop,
      edgeBottom: b.top + scroller.clientTop + scroller.clientHeight,
      ground,
    };
  }, scroll);
}

// The device rows between the row and the scroller's edge, nearest the row first, then the row's four corners one css px
// inside its box.
function ground(
  h: Held,
  edge: 'top' | 'bottom',
  scale: number,
): { gap: [number, number][]; corners: [number, number][] } {
  const x = Math.round((h.left + h.width - 20) * scale);
  const from = edge === 'bottom' ? h.bottom : h.edgeTop;
  const to = edge === 'bottom' ? h.edgeBottom : h.top;
  const gap: [number, number][] = [];
  for (let y = Math.ceil(from * scale); y < Math.floor(to * scale); y += 1) gap.push([x, y]);
  if (edge === 'top') gap.reverse();
  const near = (v: number): number => Math.round(v * scale);
  const [l, r] = [near(h.left + 1), near(h.left + h.width - 1) - 1];
  const [t, b] = [near(h.top + 1), near(h.bottom - 1) - 1];
  return {
    gap,
    corners: [
      [l, t],
      [r, t],
      [l, b],
      [r, b],
    ],
  };
}

// The list's ground is what lies in the gap and in the corners (`--sk-list-ground`, read from a probe). The gap's first
// device row, beside the row, may lean towards the row's own colour (its edge is drawn to a fraction of a pixel). A
// pixel of the rows beside it (red, their text blue) lies far off the ground and is told at once.
async function expectPlated(
  page: Page,
  held: Held,
  at: { edge: 'top' | 'bottom'; scale: number; scroll: number; keep: string | undefined },
): Promise<void> {
  const { gap, corners } = ground(held, at.edge, at.scale);
  const points = [...gap, ...corners];
  const got = await pixels(page, points, at.keep);
  const ref = held.ground;
  got.forEach((px, i) => {
    if (i === 0 && gap.length > 0) return;
    expect(
      px.every((v, k) => Math.abs(v - (ref[k] ?? 0)) <= GROUND_LEVELS),
      `pixel ${(points[i] as number[]).join(',')} at scroll ${String(at.scroll)}: ${px.join(',')} against the ground ${ref.join(',')}`,
    ).toBe(true);
  });
}

for (const scroller of ['inner', 'main'])
  for (const scale of SCALES) {
    test.describe(`the own row held in ${scroller === 'main' ? 'the docked main' : 'a scroller of the game'} at device scale ${String(scale)} (K302)`, () => {
      test.use({ deviceScaleFactor: scale, viewport: { width: 412, height: 915 } });
      test.describe.configure({ timeout: 150000 });

      for (const edge of ['bottom', 'top'] as const) {
        test(`is marked and plated, held at the ${edge}`, async ({ page }) => {
          await page.goto(
            `/?screen=own-opened&theme=light${scroller === 'main' ? '&scroller=main' : ''}`,
          );
          await page.locator('#opened-5').waitFor();
          await page.evaluate(() => {
            document.documentElement.dataset['skView'] = 'phone';
            for (const i of [4, 6]) {
              const row = document.getElementById(`opened-${String(i)}`) as HTMLElement;
              row.style.backgroundColor = 'rgb(255, 0, 0)';
              row.style.color = 'rgb(0, 0, 255)';
            }
          });
          // The premise: the phone's rule opened the box, which never scrolls.
          const opened = await page.evaluate(() => {
            const box = document.getElementById('own-opened') as HTMLElement;
            return getComputedStyle(box).overflowY;
          });
          expect(opened, 'the kit box is opened: it is not what scrolls').toBe('visible');
          for (const s of AT[edge]) {
            const held = await holdAt(page, s);
            // Soft: the pixels below are read too, so a failing run keeps its picture and says what lay in the gap.
            expect
              .soft(held.mark, `the row is marked held at scroll ${String(s)}`)
              .toBe(edge === 'bottom' ? 'foot' : 'top');
            // SK_OPENED_SHOTS=<folder> keeps the picture the pixels are read from, for a look at it.
            const shots = process.env['SK_OPENED_SHOTS'];
            const keep = shots
              ? `${shots}/${scroller}-${String(scale)}-${edge}-scroll-${String(s)}.png`
              : undefined;
            await expectPlated(page, held, { edge, scale, scroll: s, keep });
          }
        });
      }
    });
  }
