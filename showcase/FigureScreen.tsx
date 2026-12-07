/**
 * @file   showcase/FigureScreen.tsx
 * @brief  The player figure's screen (K153): `?screen=figures`.
 *
 * Responsibility: every option of each family once, on one base figure (body shapes, bottoms,
 *                 patterns, clothing colours, skin tones, head shapes, expressions, hair, hair
 *                 colours, beards, glasses, headwear, wheelchair, every held item); a row of 12
 *                 random figures; and the same 12 as a bust at 24, 32 and 48 px and whole at 64
 *                 and 128 px. ./figures.spec.ts checks it and takes its pictures. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import {
  FIGURE_BEARDS,
  FIGURE_BODIES,
  FIGURE_BOTTOMS,
  FIGURE_CLOTHING,
  FIGURE_EXPRESSIONS,
  FIGURE_GLASSES,
  FIGURE_HAIR_COLOURS,
  FIGURE_HAIRS,
  FIGURE_HEADS,
  FIGURE_HEADWEAR,
  FIGURE_ITEMS,
  FIGURE_PATTERNS,
  FIGURE_SKINS,
  FIGURE_WHEELCHAIRS,
  randomFigure,
  type FigurePart,
  type FigureSpec,
} from '../src/index.js';
import { Figure } from '../src/react/index.js';

// The base every family row changes one field of.
const BASE: FigureSpec = {
  body: 0,
  bottom: 0,
  bottomColour: 8,
  pattern: 1,
  topColour: 6,
  topSecondColour: 13,
  head: 0,
  expression: 0,
  skin: 2,
  hair: 2,
  hairColour: 2,
  beard: 0,
  glasses: 0,
  headwear: 0,
  headwearColour: 0,
  wheelchair: 0,
  item: 0,
};

// Each family with the field it sets; colour rows set a field the base shows.
const FAMILIES: readonly (readonly [
  string,
  keyof FigureSpec,
  readonly FigurePart[],
  Partial<FigureSpec>?,
])[] = [
  ['Body shapes', 'body', FIGURE_BODIES],
  ['Bottoms', 'bottom', FIGURE_BOTTOMS],
  ['Patterns', 'pattern', FIGURE_PATTERNS],
  ['Clothing colours', 'topColour', FIGURE_CLOTHING, { pattern: 0 }],
  ['Skin tones', 'skin', FIGURE_SKINS],
  ['Head shapes', 'head', FIGURE_HEADS],
  ['Expressions', 'expression', FIGURE_EXPRESSIONS],
  ['Hair', 'hair', FIGURE_HAIRS],
  ['Hair colours', 'hairColour', FIGURE_HAIR_COLOURS, { hair: 5 }],
  ['Beards', 'beard', FIGURE_BEARDS],
  ['Glasses', 'glasses', FIGURE_GLASSES],
  ['Headwear', 'headwear', FIGURE_HEADWEAR, { hair: 6 }],
  ['Wheelchair', 'wheelchair', FIGURE_WHEELCHAIRS],
  ['Held items', 'item', FIGURE_ITEMS],
];

const SEEDS = Array.from({ length: 12 }, (_, i) => String(1000 + i * 37));

const ROW = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 12,
  listStyle: 'none',
  margin: 0,
  padding: 0,
} as const;
const CELL = {
  display: 'grid',
  justifyItems: 'center',
  gap: 4,
  width: 88,
  textAlign: 'center',
} as const;

function Family(p: {
  readonly title: string;
  readonly field: keyof FigureSpec;
  readonly parts: readonly FigurePart[];
  readonly extra: Partial<FigureSpec> | undefined;
}): ReactElement {
  return (
    <section>
      <h2 className="sk-caption">{p.title}</h2>
      <ul style={ROW} data-testid={`family-${p.field}`}>
        {p.parts.map((part) => (
          <li key={part.id} style={CELL}>
            <Figure
              spec={{ ...BASE, ...p.extra, [p.field]: part.id }}
              name=""
              decorative
              size={96}
            />
            <span>{part.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Sizes(p: { readonly view: 'bust' | 'full'; readonly size: number }): ReactElement {
  return (
    <section>
      <h2 className="sk-caption">
        {p.view === 'bust' ? 'Bust' : 'Full'} at {p.size} px
      </h2>
      <ul style={{ ...ROW, alignItems: 'end' }} data-testid={`${p.view}-${String(p.size)}`}>
        {SEEDS.map((seed) => (
          <li key={seed}>
            <Figure
              spec={randomFigure(seed)}
              name={`Player ${seed}'s figure`}
              view={p.view}
              size={p.size}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FigureScreen(): ReactElement {
  return (
    <main className="showcase-screen" style={{ display: 'grid', gap: 16, padding: 16 }}>
      <h1>Player figures</h1>
      {FAMILIES.map(([title, field, parts, extra]) => (
        <Family key={title} title={title} field={field} parts={parts} extra={extra} />
      ))}
      <Sizes view="full" size={96} />
      <Sizes view="bust" size={24} />
      <Sizes view="bust" size={32} />
      <Sizes view="bust" size={48} />
      <Sizes view="full" size={64} />
      <Sizes view="full" size={128} />
    </main>
  );
}
