/**
 * @file   showcase/ownOpened.spec.ts
 * @brief  The own row held at an edge of a scroller that is not its kit box is marked and plated, its corners included (v0.68.0, K302, KF-26, K303, KF-27).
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
import { expectCornersClean, expectSidesKept } from './ownCorners.js';
import { pixels, SCALES } from './ownHeldShared.js';

// How far (levels per channel) a pixel of the gap or a corner may lie from the ground: the rows beside it are red and blue.
const GROUND_LEVELS = 3;

// How far two pixels of the box's padding, 17 css px apart, may lie from each other: the page's gradient shows through the
// padding (WebKit: up to 4 levels). The list's ground, which a plate reaching that far would paint, lies 12 or more off it.
const PADDING_LEVELS = 8;

// Scroll positions, a quarter px apart in kind: the row's own place is 320 down, 40 high, in a scroller 150 high. Held at
// the foot while its place lies past it (s up to 213), with the row above under its top corners (from 190) and the row
// below inside the gap (from 210); held at the head from 317, the row above inside the gap until 320 and the row
// below under its lower corners.
const AT = {
  bottom: [180.5, 190.25, 200.5, 211.75],
  top: [317.5, 318.25, 325.5, 335.75],
};

// The own row's roundings: square, Mini Games' 10 px and 14 px (its phone ranking) and a 16 px one (K303, KF-27, K305, KF-29).
const RADII = [0, 10, 14, 16];

interface Held {
  readonly mark: string | null;
  readonly left: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
  readonly edgeTop: number;
  readonly edgeBottom: number;
  readonly ground: readonly number[];
  // The rows before and after the own row (opened-4, opened-6).
  readonly above: { readonly top: number; readonly bottom: number };
  readonly below: { readonly top: number; readonly bottom: number };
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
    const near = (i: number): { top: number; bottom: number } => {
      const n = (
        document.getElementById(`opened-${String(i)}`) as HTMLElement
      ).getBoundingClientRect();
      return { top: n.top, bottom: n.bottom };
    };
    return {
      above: near(4),
      below: near(6),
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

// The device rows between the row and the scroller's edge, down a column near the row's right end, nearest the row first.
// The corners are read in full by ./ownCorners (K303); round 4 read four pixels one css px inside the row's box, which are
// the row itself where it is square.
function ground(h: Held, edge: 'top' | 'bottom', scale: number): [number, number][] {
  const x = Math.round((h.left + h.width - 20) * scale);
  const from = edge === 'bottom' ? h.bottom : h.edgeTop;
  const to = edge === 'bottom' ? h.edgeBottom : h.top;
  const gap: [number, number][] = [];
  for (let y = Math.ceil(from * scale); y < Math.floor(to * scale); y += 1) gap.push([x, y]);
  if (edge === 'top') gap.reverse();
  return gap;
}

// The list's ground is what lies in the gap (`--sk-list-ground`, read from a probe). The gap's first device row, beside
// the row, may lean towards the row's own colour (its edge is drawn to a fraction of a pixel). A pixel of the rows beside
// it (red, their text blue) lies far off the ground and is told at once.
async function expectPlated(
  page: Page,
  held: Held,
  at: { edge: 'top' | 'bottom'; scale: number; scroll: number; keep: string | undefined },
): Promise<void> {
  const points = ground(held, at.edge, at.scale);
  const got = await pixels(page, points, at.keep);
  const ref = held.ground;
  got.forEach((px, i) => {
    if (i === 0) return;
    expect(
      px.every((v, k) => Math.abs(v - (ref[k] ?? 0)) <= GROUND_LEVELS),
      `pixel ${(points[i] as number[]).join(',')} at scroll ${String(at.scroll)}: ${px.join(',')} against the ground ${ref.join(',')}`,
    ).toBe(true);
  });
}

// How far the plate reaches (K303): up or down no further than the gap plus 1 px beyond the row, so the neighbour row
// on that side, where it lies past that, is still red there; sideways no further than that plus the row's corner (the
// two copies of the ring that cover the corners are moved sideways by it), so the box's padding (24 px) shows the same
// colour just past that as 23 px from the row. Copies moved up and down covered the corners too but hid a strip of the
// neighbour (they failed the first check below at 1.5 and 2.625 with a radius of 10 and 16 px).
async function expectReachKept(
  page: Page,
  held: Held,
  at: { edge: 'top' | 'bottom'; scale: number; scroll: number; radius: number },
): Promise<void> {
  const reach = 4;
  const side = reach + at.radius + 1.5;
  const [x, y] = [held.left + held.width - 20, (held.top + held.bottom) / 2];
  const dev = (v: number): number => Math.round(v * at.scale);
  const points: [number, number][] = [
    [dev(held.left - side), dev(y)],
    [dev(held.left - 23), dev(y)],
    [dev(held.left + held.width + side), dev(y)],
    [dev(held.left + held.width + 23), dev(y)],
  ];
  const [nearLeft, farLeft, nearRight, farRight] = (await pixels(page, points)) as [
    number[],
    number[],
    number[],
    number[],
  ];
  const same = (a: number[], b: number[]): boolean =>
    a.every((v, k) => Math.abs(v - (b[k] ?? 0)) <= PADDING_LEVELS);
  expect(
    same(nearLeft, farLeft),
    `left of the row at scroll ${String(at.scroll)}: ${nearLeft.join(',')} against ${farLeft.join(',')}`,
  ).toBe(true);
  expect(
    same(nearRight, farRight),
    `right of the row at scroll ${String(at.scroll)}: ${nearRight.join(',')} against ${farRight.join(',')}`,
  ).toBe(true);
  await expectNeighbour(page, held, at, { x: dev(x), reach, dev });
}

// Up or down: the neighbour on the far side of the gap, where it reaches past the plate's reach, shows red there. Above a
// row held at the foot a row that reaches into the band is drawn out instead, whole or none (K365): marked, and no red.
async function expectNeighbour(
  page: Page,
  held: Held,
  at: { edge: 'top' | 'bottom'; scale: number; scroll: number },
  probing: { x: number; reach: number; dev: (v: number) => number },
): Promise<void> {
  const foot = at.edge === 'bottom';
  const near = foot ? held.above : held.below;
  const probe = foot ? held.top - probing.reach - 1.5 : held.bottom + probing.reach + 1.5;
  if (near.top >= probe - 1 || near.bottom <= probe + 1) return;
  if (foot) await expect(page.locator('#opened-4')).toHaveAttribute('data-sk-own-cut', '');
  const [px] = (await pixels(page, [[probing.x, probing.dev(probe)]])) as [number[]];
  const red = px[0] !== undefined && px[0] > 200 && (px[1] ?? 255) < 80;
  expect(
    red,
    `${foot ? 'above' : 'below'} the plate's reach at scroll ${String(at.scroll)}: ${px.join(',')}`,
  ).toBe(!foot);
}

for (const radius of RADII)
  for (const scroller of ['inner', 'main'])
    for (const scale of SCALES) {
      test.describe(`the own row, radius ${String(radius)} px, held in ${scroller === 'main' ? 'the docked main' : 'a scroller of the game'} at device scale ${String(scale)} (K302, K303)`, () => {
        test.use({ deviceScaleFactor: scale, viewport: { width: 412, height: 915 } });
        test.describe.configure({ timeout: 150000 });

        for (const edge of ['bottom', 'top'] as const) {
          test(`is marked and plated, its corners included, held at the ${edge}`, async ({
            page,
          }) => {
            await page.goto(
              `/?screen=own-opened&theme=light&radius=${String(radius)}${scroller === 'main' ? '&scroller=main' : ''}`,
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
                ? `${shots}/${scroller}-r${String(radius)}-${String(scale)}-${edge}-scroll-${String(s)}.png`
                : undefined;
              await expectPlated(page, held, { edge, scale, scroll: s, keep });
              // The four corner areas of the row plus its gap, off the row's own shape (K303, KF-27).
              await expectCornersClean(page, held, {
                edge,
                scale,
                radius,
                scroll: s,
                ground: held.ground,
              });
              await expectReachKept(page, held, { edge, scale, scroll: s, radius });
              // Sideways the plate reaches the gap plus 1 px past the row and no further (K305, KF-29).
              await expectSidesKept(page, held, { scale, scroll: s, reach: 4 });
            }
          });
        }
      });
    }
