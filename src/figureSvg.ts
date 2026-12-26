/**
 * @file   src/figureSvg.ts
 * @brief  `figureSvg(spec, options)`: the player figure as one SVG string, built for animation
 *         later (K153).
 *
 * Responsibility: the whole figure ('full', a 120 x 160 box) or its bust ('bust', a 64 x 64 box
 *                 around the head and shoulders: head, hair, beard, glasses, headwear and the
 *                 top, for lists and chat). Built ONLY from the catalogue's tables and numbers:
 *                 the spec's ids are looked up (an id the catalogue does not have throws a
 *                 RangeError) and no input text ever reaches the string. The ids of its pattern
 *                 and rim (`sk-fig-<code>-…`) come from the figure's code, so two copies of the
 *                 same figure on one page define the same thing.
 *                 Every moving part is its own group with `data-sk-part` and its pivot at the
 *                 joint (`data-sk-pivot`, and `transform="translate(pivot) rotate(turn)"`):
 *                 `figure` (the whole, no transform), `head` (neck), `face` (head's centre),
 *                 `arm-left` and `arm-right` (shoulder; sleeve, hand and the held `item`, pivot
 *                 at the hand), `leg-left` and `leg-right` (hip) or, seated,
 *                 `seated-leg-left` and `seated-leg-right`, and `wheelchair` (seat). With an item
 *                 the right arm (as seen) is raised and holds it; with none both arms hang alike.
 *                 `expression` overrides the stored expression (only the face group changes);
 *                 `pose` is 'default' or, since v0.58.0, 'cheer' (both arms up, static; an item stays
 *                 in the right hand). The figure reads in light and dark themes:
 *                 every shape has a dark outline and the whole figure a light rim.
 * Depends on:     ./figureCatalogue, ./figureCode, ./figureBody, ./figureHead, ./figureItems
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */
import { arm, bottomPart, HAND, legs, shoulders, topPattern, torso } from './figureBody.js';
import {
  FIGURE_CLOTHING,
  FIGURE_EXPRESSIONS,
  FIGURE_HAIR_COLOURS,
  FIGURE_SKINS,
  type FigureColour,
  type FigureExpression,
  type FigureSpec,
} from './figureCatalogue.js';
import { checkedFigure, figureCode } from './figureCode.js';
import { part, pick } from './figureDraw.js';
import { head } from './figureHead.js';
import { item, wheelchair } from './figureItems.js';

export type FigureView = 'full' | 'bust';
// The standing (or seated) default, and since v0.58.0 the cheer: both arms up, static. Moving poses
// (wave) need no API change; their animation is BACKLOG 144.
export type FigurePose = 'default' | 'cheer';

export interface FigureSvgOptions {
  readonly view: FigureView;
  readonly expression?: FigureExpression;
  readonly pose?: FigurePose;
}

const VIEW_BOX: Readonly<Record<FigureView, string>> = { full: '0 0 120 160', bust: '28 6 64 64' };
const POSES: readonly string[] = ['default', 'cheer'];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

// The view's width to height as a CSS `aspect-ratio` ("3 / 4"), from its view box, so the picture's
// box and its drawing cannot drift apart.
export function figureAspect(view: FigureView): string {
  const [width = 1, height = 1] = VIEW_BOX[view].split(' ').slice(2).map(Number);
  const common = gcd(width, height);
  return `${String(width / common)} / ${String(height / common)}`;
}

// The arms' rest (hanging a little outward) and the raised arm with an item.
const HANG = 10;
const RAISED = -140;

// The rim: the figure's shape grown by 1.4 units in a light colour, under the figure.
function rim(id: string): string {
  return (
    `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">` +
    '<feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="grown"/>' +
    '<feFlood flood-color="#f4f1ea"/><feComposite in2="grown" operator="in" result="rim"/>' +
    '<feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  );
}

const hex = (family: readonly FigureColour[], id: number): string => pick(family, id).hex;

function expressionId(spec: FigureSpec, key: FigureExpression | undefined): number {
  if (key === undefined) return spec.expression;
  const found = FIGURE_EXPRESSIONS.find((e) => e.key === key);
  if (found === undefined) throw new RangeError('Not a figure expression');
  return found.id;
}

function arms(spec: FigureSpec, fill: string, skin: string, pose: FigurePose): string {
  const [left, right] = shoulders(spec.body);
  const held = item(spec.item);
  const raised = held !== '' || pose === 'cheer';
  const inHand = held === '' ? '' : part('item', HAND, held, -RAISED);
  return (
    arm('arm-left', left, { fill, skin, turn: pose === 'cheer' ? -RAISED : HANG, item: '' }) +
    arm('arm-right', right, { fill, skin, turn: raised ? RAISED : -HANG, item: inHand })
  );
}

export function figureSvg(input: FigureSpec, options: FigureSvgOptions): string {
  // Read once and checked: the drawing uses only this copy of numbers (security pass, 2026-12-07).
  const spec = checkedFigure(input);
  const code = figureCode(spec);
  const { view } = options;
  // Options from plain JavaScript may hold anything: only the tables' own strings pass.
  if (typeof view !== 'string' || !Object.hasOwn(VIEW_BOX, view)) {
    throw new RangeError('Not a figure view');
  }
  if (!POSES.includes(options.pose ?? 'default')) throw new RangeError('Not a figure pose');
  const skin = pick(FIGURE_SKINS, spec.skin);
  const cloth = hex(FIGURE_CLOTHING, spec.bottomColour);
  const top = topPattern(
    spec.pattern,
    hex(FIGURE_CLOTHING, spec.topColour),
    hex(FIGURE_CLOTHING, spec.topSecondColour),
    `sk-fig-${code}-top`,
  );
  const seated = spec.wheelchair === 1;
  const full = view === 'full';
  const drawn =
    (full && seated ? wheelchair() : '') +
    (full ? legs(spec.body, spec.bottom, seated, { skin: skin.hex, cloth }) : '') +
    torso(spec.body, top.fill) +
    bottomPart(spec.body, spec.bottom, cloth, full && seated) +
    head({
      head: spec.head,
      skin: skin.hex,
      line: skin.line,
      expression: expressionId(spec, options.expression),
      hair: spec.hair,
      hairColour: hex(FIGURE_HAIR_COLOURS, spec.hairColour),
      beard: spec.beard,
      glasses: spec.glasses,
      headwear: spec.headwear,
      headwearColour: hex(FIGURE_CLOTHING, spec.headwearColour),
    }) +
    (full ? arms(spec, top.fill, skin.hex, options.pose ?? 'default') : '');
  const rimId = `sk-fig-${code}-rim`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW_BOX[view]}" width="100%" height="100%"` +
    ` aria-hidden="true" focusable="false" data-sk-view="${view}">` +
    `<defs>${top.def}${rim(rimId)}</defs>` +
    `<g class="sk-fig-figure" data-sk-part="figure" filter="url(#${rimId})">${drawn}</g></svg>`
  );
}
