/**
 * @file   src/figureHeadwear.ts
 * @brief  The player figure's glasses and headwear (K153).
 *
 * Responsibility: drawn in the head group's own space (the neck at 0 0, the head's centre at
 *                 0 -20, the eyes at -5.5 and 5.5 one unit above it). Glasses: round, square or
 *                 sunglasses, dark frames with a faint lens. Headwear in a clothing colour: a cap
 *                 (dome, brim, button), a beanie (dome, turned-up band, pompom), a hat (crown, band,
 *                 wide brim), a headscarf (around the head and the neck down to the shoulders,
 *                 the face left open) and a turban (a wrapped dome with its folds). Which hair a
 *                 headwear covers is ./figureHair's rule. Numbers and table colours only.
 * Depends on:     ./figureDraw, ./figureHair
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { FIGURE_GLASSES, idOf } from './figureCatalogue.js';
import { el, INK, inked, lined, nums, pick } from './figureDraw.js';
import { CY, type Head } from './figureHair.js';

const EYE_Y = CY - 1;
const LENS = { fill: '#ffffff', 'fill-opacity': 0.25, stroke: INK, 'stroke-width': 1.2 };

const NO_GLASSES = idOf(FIGURE_GLASSES, 'none');
const ROUND = idOf(FIGURE_GLASSES, 'round');
const SUNGLASSES = idOf(FIGURE_GLASSES, 'sunglasses');

// By glasses id: none, round, square, sunglasses.
export function glasses(id: number, h: Head): string {
  if (id === NO_GLASSES) return '';
  let lenses = '';
  for (const side of [-1, 1]) {
    const cx = side * 5.5;
    if (id === ROUND) lenses += el('circle', { cx, cy: EYE_Y, r: 4.2, ...LENS });
    else {
      const dark = id === SUNGLASSES ? { fill: '#1d1f26', 'fill-opacity': 1 } : {};
      lenses += el('rect', {
        x: cx - 4.4,
        y: EYE_Y - 3.5,
        width: 8.8,
        height: 7,
        rx: id === SUNGLASSES ? 2.5 : 1.2,
        ...LENS,
        ...dark,
      });
    }
  }
  const frame = nums`M -1.2 ${EYE_Y} Q 0 ${EYE_Y - 1.5} 1.2 ${EYE_Y} M -9.6 ${EYE_Y - 1} L ${-h.w} ${EYE_Y - 2} M 9.6 ${EYE_Y - 1} L ${h.w} ${EYE_Y - 2}`;
  return el('path', { d: frame, ...lined(INK, 1.2) }) + lenses;
}

// A darker layer over a colour, for a brim or a band (the colour stays the palette's).
const SHADE = { fill: '#000000', 'fill-opacity': 0.2 };

function cap(h: Head, c: string): string {
  const x = h.w + 1;
  const dome = nums`M ${-x} ${CY - 6} C ${-x} ${h.top - 9} ${x} ${h.top - 9} ${x} ${CY - 6} Z`;
  const brim = nums`M ${-x - 1} ${CY - 6} Q 0 ${CY - 2} ${x + 7} ${CY - 7} Q 0 ${CY - 10} ${-x - 1} ${CY - 6} Z`;
  return (
    el('path', { d: dome, ...inked(c) }) +
    el('path', { d: brim, ...inked(c) }) +
    el('path', { d: brim, ...SHADE }) +
    el('circle', { cx: 0, cy: h.top - 2.5, r: 1.6, ...inked(c, 0.9) })
  );
}

function beanie(h: Head, c: string): string {
  const x = h.w + 1.5;
  const dome = nums`M ${-x} ${CY - 5} C ${-x} ${h.top - 10} ${x} ${h.top - 10} ${x} ${CY - 5} Z`;
  const band = { x: -x - 0.5, y: CY - 10, width: 2 * x + 1, height: 6, rx: 2 };
  return (
    el('circle', { cx: 0, cy: h.top - 5, r: 4, ...inked(c) }) +
    el('path', { d: dome, ...inked(c) }) +
    el('rect', { ...band, ...inked(c) }) +
    el('rect', { ...band, ...SHADE })
  );
}

function hat(h: Head, c: string): string {
  const crown = {
    x: -h.w + 2,
    y: h.top - 9,
    width: 2 * h.w - 4,
    height: CY - 8 - (h.top - 9),
    rx: 4,
  };
  return (
    el('rect', { ...crown, ...inked(c) }) +
    el('rect', { x: crown.x, y: CY - 13, width: crown.width, height: 4, ...SHADE }) +
    el('ellipse', { cx: 0, cy: CY - 9, rx: h.w + 9, ry: 3.5, ...inked(c) })
  );
}

function headscarf(h: Head, c: string): string {
  const x = h.w + 3;
  const outer =
    nums`M ${-x} ${CY} C ${-x} ${h.top - 10} ${x} ${h.top - 10} ${x} ${CY} ` +
    nums`C ${x + 1} ${CY + 14} ${x + 6} ${CY + 22} ${x + 10} ${CY + 30} ` +
    nums`L ${-x - 10} ${CY + 30} C ${-x - 6} ${CY + 22} ${-x - 1} ${CY + 14} ${-x} ${CY} Z`;
  // The face's opening, cut out with the even-odd rule.
  const [rx, ry] = [h.w - 2.5, h.hh - 3];
  const face = nums`M ${-rx} ${CY + 1} A ${rx} ${ry} 0 1 0 ${rx} ${CY + 1} A ${rx} ${ry} 0 1 0 ${-rx} ${CY + 1} Z`;
  return el('path', { d: `${outer} ${face}`, 'fill-rule': 'evenodd', ...inked(c) });
}

function turban(h: Head, c: string): string {
  const x = h.w + 3;
  const wrap = nums`M ${-x} ${CY - 4} C ${-x - 2} ${h.top - 14} ${x + 2} ${h.top - 14} ${x} ${CY - 4} Q 0 ${CY - 9} ${-x} ${CY - 4} Z`;
  const folds = nums`M ${-x + 2} ${CY - 8} Q 0 ${h.top - 2} ${x - 3} ${h.top - 4} M ${-x + 3} ${h.top - 2} Q 2 ${h.top - 6} ${x - 1} ${CY - 9}`;
  return (
    el('path', { d: wrap, ...inked(c) }) +
    el('path', { d: folds, ...lined('#000000', 1), 'stroke-opacity': 0.3 })
  );
}

// By headwear id: none, cap, beanie, hat, headscarf, turban.
const HEADWEAR: readonly ((h: Head, c: string) => string)[] = [
  () => '',
  cap,
  beanie,
  hat,
  headscarf,
  turban,
];

export const headwear = (id: number, h: Head, colour: string): string =>
  pick(HEADWEAR, id)(h, colour);
