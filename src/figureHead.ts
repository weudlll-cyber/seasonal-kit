/**
 * @file   src/figureHead.ts
 * @brief  The player figure's head group: neck, head, hair, beard, face, glasses, headwear
 *         (K153).
 *
 * Responsibility: `head` is the group `head`, its pivot at the neck (x 60, y 54 of the full view),
 *                 drawn in this order: the hair's back layer, the neck, the head (round or oval)
 *                 in the skin colour, the beard, the face, the hair's top and cap layers, the
 *                 glasses, the headwear. The face is its own group `face` (pivot at the head's
 *                 centre), so an expression override (`smile`, `laugh`, `wink`, `cool`) changes
 *                 that group only. The face's lines are the skin tone's own line colour, which
 *                 contrasts on it (./figureCatalogue). Numbers and table colours only.
 * Depends on:     ./figureDraw, ./figureHair, ./figureHeadwear
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { FIGURE_HEADS, idOf } from './figureCatalogue.js';
import { el, inked, lined, part, pick, type Pivot } from './figureDraw.js';
import { beard, CY, hairLayers, HEADS } from './figureHair.js';
import { glasses, headwear } from './figureHeadwear.js';

const NECK: Pivot = [60, 54];

const MOUTH = '#7a2630';

// The face in its own space: the head's centre at 0 0, the eyes at y -1, the mouth from y 6.
function eyes(line: string): string {
  return (
    el('circle', { cx: -5.5, cy: -1, r: 1.7, fill: line }) +
    el('circle', { cx: 5.5, cy: -1, r: 1.7, fill: line })
  );
}

const FACES: readonly ((line: string) => string)[] = [
  // smile
  (line) => eyes(line) + el('path', { d: 'M -4.5 7 Q 0 11 4.5 7', ...lined(line, 1.5) }),
  // laugh: closed, happy eyes and an open mouth
  (line) =>
    el('path', { d: 'M -7.5 0 Q -5.5 -3.5 -3.5 0 M 3.5 0 Q 5.5 -3.5 7.5 0', ...lined(line, 1.5) }) +
    el('path', {
      d: 'M -5 5.5 Q 0 15 5 5.5 Z',
      fill: MOUTH,
      stroke: line,
      'stroke-width': 1.2,
      'stroke-linejoin': 'round',
    }),
  // wink: one eye closed, a crooked smile
  (line) =>
    el('circle', { cx: -5.5, cy: -1, r: 1.7, fill: line }) +
    el('path', { d: 'M 3.5 -0.5 Q 5.5 1 7.5 -0.5 M -4 7 Q 1 10.5 5 6', ...lined(line, 1.5) }),
  // cool: half-closed lids and a level smirk
  (line) =>
    eyes(line) +
    el('path', { d: 'M -8 -3 L -3 -2.4 M 3 -2.4 L 8 -3 M -3 8 Q 1 9 4 7', ...lined(line, 1.5) }),
];

export interface HeadLook {
  readonly head: number;
  readonly skin: string;
  readonly line: string;
  readonly expression: number;
  readonly hair: number;
  readonly hairColour: string;
  readonly beard: number;
  readonly glasses: number;
  readonly headwear: number;
  readonly headwearColour: string;
}

const OVAL = idOf(FIGURE_HEADS, 'oval');

export function head(look: HeadLook): string {
  const h = pick(HEADS, look.head);
  const hair = hairLayers(look.hair, h, look.hairColour, look.headwear);
  const skin =
    look.head === OVAL
      ? el('ellipse', { cx: 0, cy: CY, rx: h.w, ry: h.hh, ...inked(look.skin) })
      : el('circle', { cx: 0, cy: CY, r: h.w, ...inked(look.skin) });
  const face = part('face', [0, CY], pick(FACES, look.expression)(look.line));
  return part(
    'head',
    NECK,
    hair.back +
      el('rect', { x: -4.5, y: -9, width: 9, height: 12, rx: 2, ...inked(look.skin) }) +
      skin +
      beard(look.beard, h, look.hairColour) +
      face +
      hair.top +
      hair.cap +
      glasses(look.glasses, h) +
      headwear(look.headwear, h, look.headwearColour),
  );
}
