/**
 * @file   src/figureItems.ts
 * @brief  The player figure's held items and its wheelchair (K153).
 *
 * Responsibility: `item(id)` draws one of the catalogue's 23 items in its own space, the hand
 *                 gripping it at 0 0 and the item upright above it (a suitcase hangs below), in
 *                 fixed colours with the dark outline, simple enough to read at 64 px. `wheelchair`
 *                 is the group `wheelchair` (pivot at the seat's middle, x 60, y 104), in a side
 *                 view so it never reads as a bicycle: one large rear wheel with spokes and its
 *                 push rim behind the figure, the backrest with its push handle, the seat, the
 *                 front frame to the footrest and a small front caster, drawn behind the seated
 *                 figure. Numbers and fixed colours only.
 * Depends on:     ./figureDraw
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { el, INK, inked, lined, nums, outlinedLine, part, type Pivot } from './figureDraw.js';

const path = (d: string, fill: string, width?: number): string =>
  el('path', { d, ...inked(fill, width) });
// A box as [x, y, width, height].
const rect = (box: readonly [number, number, number, number], fill: string, rx = 1): string =>
  el('rect', { x: box[0], y: box[1], width: box[2], height: box[3], rx, ...inked(fill) });
const circle = (cx: number, cy: number, r: number, fill: string): string =>
  el('circle', { cx, cy, r, ...inked(fill) });

// The dice's five.
const PIPS: readonly (readonly [number, number])[] = [
  [-3.5, -12.5],
  [3.5, -12.5],
  [0, -9],
  [-3.5, -5.5],
  [3.5, -5.5],
];

// By item id, from 1 (0 is no item).
const ITEMS: Readonly<Record<number, () => string>> = {
  1: () =>
    rect([-1.6, -26, 3.2, 7], '#3f9d6b') +
    rect([-3.5, -20, 7, 20], '#3f9d6b', 2) +
    rect([-3.5, -14, 7, 5], '#f4efe2', 0),
  2: () =>
    el('path', { d: 'M 0 0 L -5 -16 M 0 0 L 0 -19 M 0 0 L 5 -16', ...lined('#3d8b46', 1.4) }) +
    circle(-5, -16, 3.6, '#e8507a') +
    circle(5, -16, 3.6, '#9b6ad6') +
    circle(0, -19, 3.6, '#f2c531') +
    path('M -5 -6 L 5 -6 L 2 3 L -2 3 Z', '#f4efe2'),
  3: () =>
    el('path', { d: 'M 0 0 Q 3 -7 0 -14', ...lined(INK, 0.8) }) +
    el('ellipse', { cx: 0, cy: -24, rx: 8, ry: 10, ...inked('#e8424f') }) +
    el('ellipse', { cx: -3, cy: -28, rx: 2, ry: 3, fill: '#ffffff', opacity: 0.5 }),
  4: () =>
    path('M -5 -8 L 5 -8 L 0 4 Z', '#d9a55b') +
    circle(0, -12, 6, '#f6c1d4') +
    circle(0, -18.5, 1.8, '#d63a3a'),
  5: () =>
    el('path', {
      d: 'M -7 -19 Q -11 -19 -9 -14 Q -8 -12 -5 -12 M 7 -19 Q 11 -19 9 -14 Q 8 -12 5 -12',
      ...lined('#c99a1e', 1.6),
    }) +
    path('M -7 -22 L 7 -22 Q 7 -10 0 -9 Q -7 -10 -7 -22 Z', '#f2c531') +
    rect([-1.5, -9, 3, 5], '#c99a1e', 0) +
    rect([-5, -4, 10, 4], '#c99a1e'),
  6: () =>
    el('path', { d: 'M 0 -20 L 0 2 Q 0 5 3 5', ...lined(INK, 1.4) }) +
    path(
      'M -16 -20 Q 0 -38 16 -20 Q 12 -23 8 -20 Q 4 -23 0 -20 Q -4 -23 -8 -20 Q -12 -23 -16 -20 Z',
      '#2f5fd0',
    ),
  7: () =>
    path('M -5 -12 L 5 -12 L 4 0 L -4 0 Z', '#f7f7f4') +
    rect([-4.6, -9, 9.2, 4], '#8a5a3b', 0) +
    rect([-5.8, -14.5, 11.6, 2.8], '#3b3b40'),
  8: () =>
    rect([-7, -18, 14, 18], '#7a4cc2') +
    rect([-7, -18, 2.5, 18], '#59349a', 0.5) +
    el('path', { d: 'M -2 -13 L 4 -13 M -2 -9 L 4 -9', ...lined('#f4efe2', 1) }),
  9: () =>
    rect([-4.5, -16, 9, 16], '#26262b', 2) +
    el('rect', { x: -3.3, y: -14.5, width: 6.6, height: 12, rx: 1, fill: '#49a7e8' }),
  10: () =>
    rect([-1.5, -30, 3, 20], '#6b4428', 0.5) +
    rect([-2.5, -34, 5, 5], '#6b4428') +
    circle(0, -12, 5.5, '#d98b3a') +
    circle(0, -5, 7, '#d98b3a') +
    el('circle', { cx: 0, cy: -9, r: 2, fill: '#3b2416' }),
  11: () =>
    path('M -8 -18 Q 0 -22 8 -18 L 0 2 Z', '#f2c531') +
    el('path', { d: 'M -8 -18 Q 0 -22 8 -18', ...lined('#c98a3a', 2.6) }) +
    circle(-2.5, -13, 1.8, '#d63a3a') +
    circle(2.5, -10, 1.8, '#d63a3a') +
    circle(0, -5, 1.6, '#d63a3a'),
  12: () =>
    outlinedLine(
      'M -6 -3 C -12 -10 -8 -20 0 -14 C 8 -20 12 -10 6 -3 M -6 -3 L 4 -14 M 6 -3 L -4 -14',
      '#a8642c',
      2.6,
    ),
  13: () =>
    outlinedLine('M 0 2 L 0 -30', '#8d939c', 1.4) + path('M 0 -30 L 16 -25.5 L 0 -21 Z', '#d63a3a'),
  14: () =>
    rect([-7, -14, 14, 12], '#2e9e5b', 0.5) +
    rect([-8, -17, 16, 4], '#2e9e5b', 0.5) +
    el('rect', { x: -1.5, y: -17, width: 3, height: 15, fill: '#f2c531' }) +
    el('ellipse', { cx: -3, cy: -19, rx: 3, ry: 2, ...inked('#f2c531', 0.9) }) +
    el('ellipse', { cx: 3, cy: -19, rx: 3, ry: 2, ...inked('#f2c531', 0.9) }),
  15: () =>
    path('M -2 -1 L 2 -1 L 9 -22 L 3 -23 Z', '#e76fae') +
    path('M 9 -22 L 3 -23 L 3 -29 L 14 -25 Z', '#f2c531'),
  16: () =>
    circle(0, -7, 7, '#f4f8fc') + el('path', { d: 'M -4 -3 Q 0 0 4 -3', ...lined('#9fb3c8', 1) }),
  17: () =>
    path('M 0 0 L -14 -14 A 20 20 0 0 1 14 -14 Z', '#e8507a') +
    el('path', { d: 'M 0 0 L -7 -18.5 M 0 0 L 0 -20 M 0 0 L 7 -18.5', ...lined('#9c2e52', 0.8) }),
  18: () =>
    el('ellipse', { cx: -4.5, cy: -8, rx: 5, ry: 7, ...inked('#ee8a2a') }) +
    el('ellipse', { cx: 4.5, cy: -8, rx: 5, ry: 7, ...inked('#ee8a2a') }) +
    el('ellipse', { cx: 0, cy: -8, rx: 5.5, ry: 7.5, ...inked('#f39a3c') }) +
    rect([-1, -18.5, 2, 4], '#3d8b46', 0.5),
  19: () =>
    el('path', { d: 'M -7 -12 Q -13 -16 -6 -19', ...lined(INK, 1.6) }) +
    path('M 3 -10 L 14 -18 L 15.5 -15.5 L 4 -6 Z', '#1fa3a0') +
    rect([-7, -14, 11, 13], '#1fa3a0', 1.5),
  20: () =>
    circle(0, -9, 9, '#e8424f') +
    circle(0, -9, 5, '#ffffff') +
    el('path', { d: 'M -2 -11.5 L 2 -11.5 L -0.5 -6', ...lined(INK, 1.2) }),
  21: () =>
    rect([-7, -16, 14, 14], '#ffffff', 2.5) +
    PIPS.map(([cx, cy]) => el('circle', { cx, cy, r: 1.3, fill: INK })).join(''),
  22: () =>
    outlinedLine('M -3 3 L -3 0 L 3 0 L 3 3', '#3b3b40', 1.2) +
    rect([-9, 3, 18, 13], '#8a5a3b', 2) +
    el('path', { d: 'M -5 3 L -5 16 M 5 3 L 5 16', ...lined('#5e3c25', 1.2) }),
  23: () => outlinedLine('M -6 -20 L -6 -10 A 6 6 0 0 0 6 -10 L 6 -20', '#8d939c', 3.2),
};

export const item = (id: number): string => ITEMS[id]?.() ?? '';

// The rear wheel, seen from the side: tyre, spokes, the push rim inside it and the hub.
const SPOKES = 'M -15 -15 L 15 15 M -15 15 L 15 -15 M -21 0 L 21 0 M 0 -21 L 0 21';
const REAR: Pivot = [-8, 19];
const CASTER: Pivot = [30, 36];

function rearWheel(): string {
  return (
    nums`<g transform="translate(${REAR[0]} ${REAR[1]})">` +
    el('circle', { cx: 0, cy: 0, r: 22, ...lined('#3a3d45', 3.2) }) +
    el('path', { d: SPOKES, ...lined('#9aa0aa', 0.8) }) +
    el('circle', { cx: 0, cy: 0, r: 17.5, ...lined('#c3c8d0', 1.6) }) +
    circle(0, 0, 3, '#9aa0aa') +
    '</g>'
  );
}

// The chair in its own space, in a side view with the figure seated facing right (as seen): the
// seat's middle at 0 0 (x 60, y 104 of the full view). The large rear wheel with its push rim
// behind the figure, the backrest with its push handle beside the back, the seat under the
// thighs, the front frame down to the footrest and a small front caster on the same ground.
export function wheelchair(): string {
  const frame = '#4a4e57';
  return part(
    'wheelchair',
    [60, 104],
    outlinedLine('M -24 2 L -24 -38 L -31 -38', frame, 2.4) +
      rect([-27, -34, 5, 30], '#2d2a30', 1.5) +
      rearWheel() +
      outlinedLine(nums`M 20 4 L 25 30 M 26 30 L ${CASTER[0]} ${CASTER[1]}`, frame, 2) +
      rect([-25, 1, 49, 6], '#2d2a30', 2) +
      rect([19, 30, 20, 3.5], frame, 1) +
      el('circle', { cx: CASTER[0], cy: CASTER[1], r: 5, ...inked('#3a3d45') }) +
      circle(CASTER[0], CASTER[1], 1.4, '#9aa0aa'),
  );
}
