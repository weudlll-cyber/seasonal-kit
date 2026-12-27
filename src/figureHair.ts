/**
 * @file   src/figureHair.ts
 * @brief  The player figure's hair and beard, drawn around the head's shape (K153).
 *
 * Responsibility: drawn in the head group's own space (the neck at 0 0, the head's centre at
 *                 0 -20). Each hair style has up to three layers: `back` (behind the head: long
 *                 hair, a ponytail, braids), `top` (above it: spikes, a bun) and `cap` (on it: the
 *                 hair over the scalp and the fringe, curls included). A headscarf or a turban
 *                 covers all hair, as it really does; a cap, a beanie or a hat covers the top
 *                 layer (the cap layer lies under it, the back layer shows). The beard is in the
 *                 hair colour and leaves the mouth free. Numbers and table colours only.
 * Depends on:     ./figureDraw
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { FIGURE_BEARDS, FIGURE_HEADWEAR, idOf } from './figureCatalogue.js';
import { el, INK, inked, lined, nums, pick } from './figureDraw.js';

// The head's half width, half height and top, in the head group's space.
export interface Head {
  readonly w: number;
  readonly hh: number;
  readonly top: number;
}

// The head's centre, under the neck's pivot.
export const CY = -20;

export const HEADS: readonly Head[] = [
  { w: 16, hh: 16, top: -36 },
  { w: 14, hh: 18, top: -38 },
];

// The scalp's hair with a fringe; `rise` sets how far it stands off the head.
function cap(h: Head, colour: string, rise: number): string {
  const x = h.w + 1.5;
  const half = h.w * 0.5;
  const path =
    nums`M ${-x} ${CY + 2} C ${-x} ${h.top - rise} ${x} ${h.top - rise} ${x} ${CY + 2} ` +
    nums`C ${h.w} ${CY - 6} ${half} ${CY - 9} 0 ${CY - 9} C ${-half} ${CY - 9} ${-h.w} ${CY - 6} ${-x} ${CY + 2} Z`;
  return el('path', { d: path, ...inked(colour) });
}

// Hair parted on the left: the fringe sweeps to the right, a thin parting line.
function sidePart(h: Head, colour: string): string {
  const x = h.w + 1.5;
  const path =
    nums`M ${-x} ${CY + 2} C ${-x} ${h.top - 9} ${x} ${h.top - 9} ${x} ${CY + 2} ` +
    nums`C ${h.w} ${CY - 4} 4 ${CY - 6} -3 ${CY - 11} C ${-h.w * 0.6} ${CY - 8} ${-h.w} ${CY - 5} ${-x} ${CY + 2} Z`;
  return (
    el('path', { d: path, ...inked(colour) }) +
    el('path', { d: nums`M -5 ${h.top} Q -4 ${CY - 8} -3 ${CY - 11}`, ...lined(INK, 0.9) })
  );
}

function curls(h: Head, colour: string): string {
  const r = h.w + 0.5;
  let drawn = cap(h, colour, 9);
  for (let k = 0; k <= 6; k += 1) {
    const a = Math.PI + (k * Math.PI) / 6;
    drawn += el('circle', {
      cx: r * Math.cos(a),
      cy: CY - 1 + r * Math.sin(a),
      r: 5,
      ...inked(colour),
    });
  }
  return drawn;
}

function spikes(h: Head, colour: string): string {
  return [-2, -1, 0, 1, 2]
    .map((i) => {
      const tip = h.top - 8 + Math.abs(i) * 2;
      const points = nums`${i * 6 - 3.5},${h.top + 5} ${i * 6.5},${tip} ${i * 6 + 3.5},${h.top + 5}`;
      return el('polygon', { points, ...inked(colour) });
    })
    .join('');
}

function longBack(h: Head, colour: string): string {
  const x = h.w + 3;
  const path =
    nums`M ${-x} ${CY} Q ${-x} ${h.top - 4} 0 ${h.top - 4} Q ${x} ${h.top - 4} ${x} ${CY} ` +
    nums`L ${x + 1} ${CY + 30} L ${-x - 1} ${CY + 30} Z`;
  return el('path', { d: path, ...inked(colour) });
}

function ponytail(h: Head, colour: string): string {
  const cx = h.w + 4;
  return (
    el('ellipse', {
      cx,
      cy: CY + 4,
      rx: 4.5,
      ry: 11,
      transform: nums`rotate(-12 ${cx} ${CY + 4})`,
      ...inked(colour),
    }) + el('circle', { cx: h.w + 1.5, cy: CY - 6, r: 2, ...inked('#e76fae', 1) })
  );
}

function braids(h: Head, colour: string): string {
  let drawn = '';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k += 1) {
      drawn += el('ellipse', {
        cx: side * (h.w + 0.5),
        cy: CY + 4 + k * 6.5,
        rx: 3.6,
        ry: 3.9,
        ...inked(colour),
      });
    }
  }
  return drawn;
}

export interface HairLayers {
  readonly back: string;
  readonly top: string;
  readonly cap: string;
}

type Style = (h: Head, colour: string) => Partial<HairLayers>;

// By hair id: none, buzz, short, side part, spiky, curly, long straight, ponytail, bun, braids.
const STYLES: readonly Style[] = [
  () => ({}),
  (h, c) => ({ cap: cap(h, c, 7) }),
  (h, c) => ({ cap: cap(h, c, 9) }),
  (h, c) => ({ cap: sidePart(h, c) }),
  (h, c) => ({ top: spikes(h, c), cap: cap(h, c, 9) }),
  (h, c) => ({ cap: curls(h, c) }),
  (h, c) => ({ back: longBack(h, c), cap: cap(h, c, 9) }),
  (h, c) => ({ back: ponytail(h, c), cap: cap(h, c, 9) }),
  (h, c) => ({
    top: el('circle', { cx: 0, cy: h.top - 3, r: 6.5, ...inked(c) }),
    cap: cap(h, c, 9),
  }),
  (h, c) => ({ back: braids(h, c), cap: cap(h, c, 9) }),
];

// Cap, beanie and hat cover the top layer; headscarf and turban (from this id on) cover all.
const NO_HEADWEAR = idOf(FIGURE_HEADWEAR, 'none');
const HEADSCARF = idOf(FIGURE_HEADWEAR, 'headscarf');
export function hairLayers(hair: number, h: Head, colour: string, headwear: number): HairLayers {
  const drawn = headwear >= HEADSCARF ? {} : pick(STYLES, hair)(h, colour);
  return {
    back: drawn.back ?? '',
    top: headwear === NO_HEADWEAR ? (drawn.top ?? '') : '',
    cap: drawn.cap ?? '',
  };
}

function moustache(): string {
  const path = nums`M -6 ${CY + 5} Q -3 ${CY + 2.6} 0 ${CY + 4.4} Q 3 ${CY + 2.6} 6 ${CY + 5} Q 3 ${CY + 6.6} 0 ${CY + 5.6} Q -3 ${CY + 6.6} -6 ${CY + 5} Z`;
  return path;
}

const STUBBLE = idOf(FIGURE_BEARDS, 'stubble');
const MOUSTACHE = idOf(FIGURE_BEARDS, 'moustache');
const GOATEE = idOf(FIGURE_BEARDS, 'goatee');
const FULL_BEARD = idOf(FIGURE_BEARDS, 'full');

// By beard id: none, stubble, moustache, goatee, full beard; in the hair colour.
export function beard(id: number, h: Head, colour: string): string {
  const low = CY + h.hh;
  const tash = el('path', { d: moustache(), ...inked(colour, 0.9) });
  if (id === STUBBLE) {
    const path = nums`M ${-h.w + 2} ${CY + 3} Q ${-h.w + 3} ${low - 1} 0 ${low} Q ${h.w - 3} ${low - 1} ${h.w - 2} ${CY + 3} Q 0 ${CY + 12} ${-h.w + 2} ${CY + 3} Z`;
    return el('path', { d: path, fill: colour, opacity: 0.45 });
  }
  if (id === MOUSTACHE) return tash;
  if (id === GOATEE) {
    const chin = nums`M -3.5 ${CY + 11.5} Q 0 ${CY + 10.5} 3.5 ${CY + 11.5} L 2.5 ${low + 1} Q 0 ${low + 3} -2.5 ${low + 1} Z`;
    return el('path', { d: chin, ...inked(colour, 0.9) }) + tash;
  }
  if (id === FULL_BEARD) {
    const path =
      nums`M ${-h.w} ${CY} Q ${-h.w} ${low + 4} 0 ${low + 5} Q ${h.w} ${low + 4} ${h.w} ${CY} ` +
      nums`L ${h.w - 3} ${CY + 2} Q ${h.w - 4} ${CY + 11} 0 ${CY + 11} Q ${-h.w + 4} ${CY + 11} ${-h.w + 3} ${CY + 2} Z`;
    return el('path', { d: path, ...inked(colour) }) + tash;
  }
  return '';
}
