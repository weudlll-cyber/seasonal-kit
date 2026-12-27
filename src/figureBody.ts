/**
 * @file   src/figureBody.ts
 * @brief  The player figure's body: the top with its pattern, the bottom, the legs (standing or
 *         seated) and the arms as sleeves with a hand (K153).
 *
 * Responsibility: drawn in the full view's 120 x 160 box, the figure's middle at x 60:
 *                 - `topPattern` gives the top's fill (the base colour, or a pattern of base and
 *                   second colour as an SVG <pattern> whose id is made from the figure's code)
 *                   and its definition;
 *                 - `torso` is the top (group `torso`); `bottomPart` the bottom's upper part on it
 *                   (group `bottom`: the waist of trousers and shorts, a skirt, the dungarees' bib
 *                   and straps);
 *                 - `legs` are the groups `leg-left` and `leg-right` (pivot at the hip) or, in a
 *                   wheelchair, `seated-leg-left` and `seated-leg-right`, each with its shoe;
 *                 - `arm` is one group `arm-left` or `arm-right` (pivot at the shoulder): the
 *                   sleeve in the top's fill and the hand in the skin colour, and the held item
 *                   in the hand when there is one (./figureItems). Left and right as seen.
 *                 Numbers and table colours only.
 * Depends on:     ./figureDraw, ./figureCatalogue
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import {
  el,
  inked,
  nums,
  outlinedLine,
  part,
  pick,
  type Pivot,
  SHOE,
  still,
} from './figureDraw.js';
import { FIGURE_BOTTOMS, idOf } from './figureCatalogue.js';

const MID = 60;

// The bottoms the drawing treats on their own, named by the catalogue's keys (not by bare numbers).
const LONG_TROUSERS = idOf(FIGURE_BOTTOMS, 'long-trousers');
const SHORT_TROUSERS = idOf(FIGURE_BOTTOMS, 'short-trousers');
const SHORT_SKIRT = idOf(FIGURE_BOTTOMS, 'short-skirt');
const LONG_SKIRT = idOf(FIGURE_BOTTOMS, 'long-skirt');
const DUNGAREES = idOf(FIGURE_BOTTOMS, 'dungarees');

interface Build {
  readonly shoulder: number;
  readonly waist: number;
  readonly hip: number;
}

// Slim, broad: by body id.
const BUILDS: readonly Build[] = [
  { shoulder: 14, waist: 12, hip: 6.5 },
  { shoulder: 19, waist: 17, hip: 8.5 },
];

const buildOf = (body: number): Build => pick(BUILDS, body);

export function shoulders(body: number): readonly [Pivot, Pivot] {
  const s = buildOf(body).shoulder - 3.5;
  return [
    [MID - s, 61],
    [MID + s, 61],
  ];
}

// The top's fill and, for a pattern, its <pattern> definition (period 6 units).
export function topPattern(
  pattern: number,
  base: string,
  second: string,
  id: string,
): { readonly fill: string; readonly def: string } {
  const ground = el('rect', { width: 6, height: 6, fill: base });
  const marks = pick(
    [
      '',
      el('rect', { width: 6, height: 3, fill: second }),
      el('rect', { width: 3, height: 6, fill: second }),
      el('rect', { width: 3, height: 6, fill: second, opacity: 0.6 }) +
        el('rect', { width: 6, height: 3, fill: second, opacity: 0.6 }),
      el('circle', { cx: 3, cy: 3, r: 1.4, fill: second }),
    ],
    pattern,
  );
  if (marks === '') return { fill: base, def: '' };
  const open = `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse">`;
  return { fill: `url(#${id})`, def: `${open}${ground}${marks}</pattern>` };
}

export function torso(body: number, fill: string): string {
  const { shoulder: s, waist: w } = buildOf(body);
  const [l, r] = [MID - s, MID + s];
  const path = nums`M ${l + 3} 57 Q ${l} 57 ${l} 61 L ${MID - w} 100 L ${MID + w} 100 L ${r} 61 Q ${r} 57 ${r - 3} 57 Z`;
  return still('torso', el('path', { d: path, ...inked(fill) }));
}

const SKIRT_HEM: Readonly<Record<number, readonly [number, number]>> = {
  [SHORT_SKIRT]: [118, 6],
  [LONG_SKIRT]: [146, 10],
};

// Seated, a skirt ends on the lap (its cloth goes on with the legs, see seatedLeg).
const SEATED_HEM: readonly [number, number] = [108, 2];

export function bottomPart(body: number, bottom: number, cloth: string, seated: boolean): string {
  const { shoulder: s, waist: w } = buildOf(body);
  const hem = SKIRT_HEM[bottom];
  if (hem !== undefined) {
    const [y, flare] = seated ? SEATED_HEM : hem;
    const path = nums`M ${MID - w} 92 L ${MID + w} 92 L ${MID + w + flare} ${y} L ${MID - w - flare} ${y} Z`;
    return still('bottom', el('path', { d: path, ...inked(cloth) }));
  }
  const waist = nums`M ${MID - w} 92 L ${MID + w} 92 L ${MID + w + 0.5} 106 L ${MID - w - 0.5} 106 Z`;
  let drawn = el('path', { d: waist, ...inked(cloth) });
  if (bottom === DUNGAREES) {
    // Dungarees: the bib, its straps over the shoulders and two buttons.
    for (const side of [-1, 1]) {
      const strap = nums`M ${MID + side * 6.5} 74 L ${MID + side * (s - 5)} 58`;
      drawn += outlinedLine(strap, cloth, 2.4);
    }
    drawn += el('rect', { x: MID - 8, y: 72, width: 16, height: 22, rx: 1.5, ...inked(cloth) });
    for (const side of [-1, 1]) {
      drawn += el('circle', { cx: MID + side * 5, cy: 75.5, r: 1.1, fill: '#f2c531' });
    }
  }
  return still('bottom', drawn);
}

// Which bottoms cover the whole leg, and which only its top (shorts).
const FULL_LEG = new Set([LONG_TROUSERS, DUNGAREES]);

function standingLeg(side: number, bottom: number, skin: string, cloth: string): string {
  const leg = { x: -5, y: 0, width: 10, height: 50, rx: 3 };
  let body = el('rect', { ...leg, ...inked(FULL_LEG.has(bottom) ? cloth : skin) });
  if (bottom === SHORT_TROUSERS) body += el('rect', { ...leg, height: 20, ...inked(cloth) });
  return body + el('ellipse', { cx: side * 1.5, cy: 51.5, rx: 7, ry: 4, ...inked(SHOE) });
}

// Seated, in the chair's side view: the thigh forward (to the right as seen), the shin down to
// the footrest, the shoe on it pointing forward. Both legs alike; the left one is behind. Every
// bottom covers the thigh (a skirt lies on the lap); a long skirt covers the shin too.
function seatedLeg(bottom: number, skin: string, cloth: string): string {
  const shin = FULL_LEG.has(bottom) || bottom === LONG_SKIRT ? cloth : skin;
  return (
    el('rect', { x: 17, y: -1, width: 10, height: 30, rx: 3.5, ...inked(shin) }) +
    el('rect', { x: -4, y: -5, width: 28, height: 10, rx: 4.5, ...inked(cloth) }) +
    el('ellipse', { cx: 25, cy: 30.5, rx: 7.5, ry: 3.5, ...inked(SHOE) })
  );
}

export function legs(
  body: number,
  bottom: number,
  seated: boolean,
  colours: { readonly skin: string; readonly cloth: string },
): string {
  const { hip } = buildOf(body);
  return [-1, 1]
    .map((side) => {
      const name = `${seated ? 'seated-' : ''}leg-${side < 0 ? 'left' : 'right'}`;
      const pivot: Pivot = seated ? [MID + side * 2.5, 100] : [MID + side * hip, 98];
      const drawn = seated
        ? seatedLeg(bottom, colours.skin, colours.cloth)
        : standingLeg(side, bottom, colours.skin, colours.cloth);
      return part(name, pivot, drawn);
    })
    .join('');
}

// The hand's place in an arm's own drawing: the end of the sleeve.
export const HAND: Pivot = [0, 38];

export function arm(
  name: 'arm-left' | 'arm-right',
  pivot: Pivot,
  look: {
    readonly fill: string;
    readonly skin: string;
    readonly turn: number;
    readonly item: string;
  },
): string {
  const sleeve = el('rect', { x: -4.5, y: -4, width: 9, height: 38, rx: 4.5, ...inked(look.fill) });
  const hand = el('circle', { cx: HAND[0], cy: HAND[1], r: 4.6, ...inked(look.skin) });
  return part(name, pivot, sleeve + look.item + hand, look.turn);
}
