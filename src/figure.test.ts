/**
 * @file   src/figure.test.ts
 * @brief  The player figure's catalogue, code, random figure and SVG (K153).
 *
 * Responsibility: ids are unique per family and the code's fields cover the spec; the face lines
 *                 contrast 3:1 or more on every skin tone; codes round-trip and keep version 1's
 *                 length; randomFigure is deterministic and stays in the catalogue; figureSvg
 *                 draws every id of every family, carries only fixed characters, names every
 *                 movable group with its pivot, and an expression override changes the face group
 *                 only; hostile options and specs throw instead of reaching the string.
 * Depends on:     vitest, ../scripts/contrast.mjs
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { contrast, parseColour } from '../scripts/contrast.mjs';
import {
  FIGURE_BEARDS,
  FIGURE_BOTTOMS,
  FIGURE_EXPRESSIONS,
  FIGURE_FIELDS,
  FIGURE_GLASSES,
  FIGURE_HEADS,
  FIGURE_HEADWEAR,
  FIGURE_ITEMS,
  FIGURE_SKINS,
  idOf,
  type FigureExpression,
  type FigureSpec,
} from './figureCatalogue.js';
import { figureCode, parseFigure } from './figureCode.js';
import { randomFigure } from './figureRandom.js';
import { pick } from './figureDraw.js';
import { figureSvg, type FigurePose, type FigureView } from './figureSvg.js';

const BASE = randomFigure('base');
const SEEDS = Array.from({ length: 300 }, (_, i) => `seed-${String(i)}`);
const parts = (svg: string): Map<string, string> =>
  new Map(
    [...svg.matchAll(/data-sk-part="([a-z-]+)" data-sk-pivot="([\d.-]+ [\d.-]+)"/g)].map((m) => [
      m[1] ?? '',
      m[2] ?? '',
    ]),
  );

describe('the catalogue', () => {
  it('has unique ids in every family, and the code covers every field of a spec', () => {
    for (const [, family] of FIGURE_FIELDS) {
      expect(new Set(family.map((p) => p.id)).size).toBe(family.length);
      // Every id is its index: the drawing looks parts up by it.
      expect(family.map((p) => p.id)).toEqual(family.map((_, i) => i));
    }
    expect(FIGURE_FIELDS.map(([field]) => field).sort()).toEqual(Object.keys(BASE).sort());
  });

  it('names the expression keys of the type the same as the rows', () => {
    // A key added to one and not to the other fails here, or at the type of this record.
    const named: Record<FigureExpression, true> = {
      smile: true,
      laugh: true,
      wink: true,
      cool: true,
    };
    expect(FIGURE_EXPRESSIONS.map((e) => e.key).sort()).toEqual(Object.keys(named).sort());
  });

  it('keeps the first ids where they are (append-only)', () => {
    expect(FIGURE_ITEMS.map((i) => i.key).slice(0, 4)).toEqual([
      'none',
      'bottle',
      'flowers',
      'balloon',
    ]);
    // A part appended later is allowed: only the keys that exist are held in place.
    expect(FIGURE_HEADWEAR.map((h) => h.key).slice(0, 6)).toEqual([
      'none',
      'cap',
      'beanie',
      'hat',
      'headscarf',
      'turban',
    ]);
  });

  it.each(FIGURE_SKINS)('face lines contrast 3:1 or more on $name', (skin) => {
    expect(contrast(parseColour(skin.line), parseColour(skin.hex))).toBeGreaterThanOrEqual(3);
  });
});

describe('the code', () => {
  it('round-trips, 19 characters of [0-9a-z] starting with version 1', () => {
    for (const seed of SEEDS) {
      const spec = randomFigure(seed);
      const code = figureCode(spec);
      expect(code).toMatch(/^1[0-9a-z]{18}$/);
      expect(parseFigure(code)).toEqual(spec);
    }
  });

  it('refuses a spec with an id the catalogue does not have', () => {
    expect(() => figureCode({ ...BASE, item: 24 })).toThrow(RangeError);
    expect(() => figureCode({ ...BASE, skin: 1.5 })).toThrow(RangeError);
    expect(() => figureCode({ ...BASE, hair: '<b>' as unknown as number })).toThrow(RangeError);
  });

  it('randomFigure is deterministic and its figures differ', () => {
    expect(randomFigure('42')).toEqual(randomFigure('42'));
    const codes = new Set(SEEDS.map((s) => figureCode(randomFigure(s))));
    expect(codes.size).toBeGreaterThan(290);
  });
});

const GROUPS = ['head', 'face', 'arm-left', 'arm-right', 'leg-left', 'leg-right'];

describe('figureSvg', () => {
  it('draws every id of every family in both views, with fixed characters only', () => {
    for (const [field, family] of FIGURE_FIELDS) {
      for (const part of family) {
        const spec: FigureSpec = { ...BASE, [field]: part.id };
        for (const view of ['full', 'bust'] as const) {
          const svg = figureSvg(spec, { view });
          expect(svg).toMatch(/^<svg [ -~]+<\/svg>$/);
          expect(svg).not.toMatch(/NaN|undefined|null|\[object/);
        }
      }
    }
  });

  it('every held item draws something, and only with an item is the arm raised', () => {
    const rest = figureSvg({ ...BASE, item: 0 }, { view: 'full' });
    expect(rest).not.toContain('data-sk-part="item"');
    // Both arms hang alike, mirrored.
    expect(rest).toMatch(/data-sk-part="arm-left"[^>]*rotate\(10\)/);
    expect(rest).toMatch(/data-sk-part="arm-right"[^>]*rotate\(-10\)/);
    for (const item of FIGURE_ITEMS.slice(1)) {
      const svg = figureSvg({ ...BASE, item: item.id }, { view: 'full' });
      expect(svg).toMatch(
        /data-sk-part="item" data-sk-pivot="0 38" transform="translate\(0 38\) rotate\(140\)"><[a-z]/,
      );
      expect(svg).toMatch(/data-sk-part="arm-right"[^>]*rotate\(-140\)/);
    }
  });

  it('names every movable group with its pivot at the joint', () => {
    const standing = parts(figureSvg({ ...BASE, wheelchair: 0, body: 0 }, { view: 'full' }));
    expect([...standing.keys()]).toEqual(expect.arrayContaining(GROUPS));
    expect(standing.get('head')).toBe('60 54');
    expect(standing.get('face')).toBe('0 -20');
    expect([standing.get('arm-left'), standing.get('arm-right')]).toEqual(['49.5 61', '70.5 61']);
    expect([standing.get('leg-left'), standing.get('leg-right')]).toEqual(['53.5 98', '66.5 98']);
    const seated = parts(figureSvg({ ...BASE, wheelchair: 1 }, { view: 'full' }));
    expect(seated.get('wheelchair')).toBe('60 104');
    expect(seated.has('seated-leg-left') && seated.has('seated-leg-right')).toBe(true);
    expect(seated.has('leg-left')).toBe(false);
  });
  it('as a bust: head, face and the top, no arms, legs or wheelchair', () => {
    const bust = figureSvg({ ...BASE, wheelchair: 1, item: 3 }, { view: 'bust' });
    expect([...parts(bust).keys()].sort()).toEqual(['face', 'head']);
    expect(bust).toContain('viewBox="28 6 64 64"');
    expect(bust).toContain('data-sk-part="torso"');
  });

  it('an expression override changes the face group only', () => {
    const face = /<g class="sk-fig-face"[^>]*>.*?<\/g>/;
    const stored = figureSvg({ ...BASE, expression: 0 }, { view: 'full' });
    const laugh = figureSvg({ ...BASE, expression: 0 }, { view: 'full', expression: 'laugh' });
    expect(laugh).not.toBe(stored);
    expect(laugh.replace(face, '')).toBe(stored.replace(face, ''));
    expect(laugh.match(face)?.[0]).toBe(
      figureSvg({ ...BASE, expression: 1 }, { view: 'full' }).match(face)?.[0],
    );
  });
});

describe('figureSvg: hair and rim', () => {
  it('a headscarf or turban hides all hair, a cap only what is above the head', () => {
    // Pink hair (9) on long hair (6): its colour shows exactly where the hair is drawn.
    const hair = { ...BASE, hair: 6, hairColour: 9, beard: 0, headwearColour: 0 };
    const pink = '#ee7fb8';
    expect(figureSvg({ ...hair, headwear: 0 }, { view: 'full' })).toContain(pink);
    expect(figureSvg({ ...hair, headwear: 1 }, { view: 'full' })).toContain(pink);
    for (const covering of [4, 5]) {
      expect(figureSvg({ ...hair, headwear: covering }, { view: 'full' })).not.toContain(pink);
    }
    const bun = { ...hair, hair: 8 };
    const count = (svg: string): number => svg.split(pink).length;
    expect(count(figureSvg({ ...bun, headwear: 2 }, { view: 'full' }))).toBeLessThan(
      count(figureSvg({ ...bun, headwear: 0 }, { view: 'full' })),
    );
  });

  it('has a dark outline and a light rim, so it reads in both themes', () => {
    const svg = figureSvg(BASE, { view: 'full' });
    expect(svg).toContain('stroke="#22202a"');
    expect(svg).toMatch(/<filter id="sk-fig-1[0-9a-z]{18}-rim"/);
    expect(svg).toContain('flood-color="#f4f1ea"');
  });
});

describe('figureSvg: hostile input', () => {
  it('a table miss throws instead of drawing something else', () => {
    expect(() => pick([], 0)).toThrow(RangeError);
  });

  it('throws for hostile options instead of writing them', () => {
    const hostile = '"><script>x</script>';
    expect(() => figureSvg(BASE, { view: hostile as unknown as FigureView })).toThrow(RangeError);
    expect(() => figureSvg(BASE, { view: 'toString' as unknown as FigureView })).toThrow(
      RangeError,
    );
    expect(() =>
      figureSvg(BASE, { view: 'full', expression: hostile as unknown as FigureExpression }),
    ).toThrow(RangeError);
    expect(() => figureSvg(BASE, { view: 'full', pose: hostile as unknown as FigurePose })).toThrow(
      RangeError,
    );
    expect(() =>
      figureSvg({ ...BASE, item: hostile as unknown as FigureSpec['item'] }, { view: 'full' }),
    ).toThrow(RangeError);
    expect(figureSvg(BASE, { view: 'full', pose: 'default' })).toBe(
      figureSvg(BASE, { view: 'full' }),
    );
  });

  // Security pass of 2026-12-07: a value that answers differently on a second read.
  it('reads a spec and the view once, so a changing getter cannot reach the string', () => {
    const turning = (first: unknown, later: unknown) => {
      let reads = 0;
      return () => (reads++ === 0 ? first : later);
    };
    const spec = { ...BASE };
    Object.defineProperty(spec, 'skin', { get: turning(0, { toString: () => '"/><x y="' }) });
    expect(figureSvg(spec, { view: 'full' })).not.toContain('<x');
    const view = { toString: turning('full', '"><x y="') };
    expect(() => figureSvg(BASE, { view: view as unknown as FigureView })).toThrow(RangeError);
    expect(() => figureSvg(null as unknown as FigureSpec, { view: 'full' })).toThrow(RangeError);
  });
});

describe('figureSvg in a wheelchair', () => {
  it('seats both legs side by side, each pivot at its hip', () => {
    const seated = parts(figureSvg({ ...BASE, wheelchair: 1 }, { view: 'full' }));
    expect([seated.get('seated-leg-left'), seated.get('seated-leg-right')]).toEqual([
      '57.5 100',
      '62.5 100',
    ]);
  });

  it('seated, a skirt ends on the lap; standing, at its own hem', () => {
    const long = { ...BASE, bottom: 3, body: 0 };
    const hem = (wheelchair: number): string | undefined =>
      /class="sk-fig-bottom"[^>]*><path d="M [\d.]+ 92 L [\d.]+ 92 L [\d.]+ (\d+)/.exec(
        figureSvg({ ...long, wheelchair }, { view: 'full' }),
      )?.[1];
    expect([hem(0), hem(1)]).toEqual(['146', '108']);
    // Seated, the shin shows the skin under shorts and a short skirt, the cloth under a long one.
    const shin = (bottom: number): string | undefined =>
      /data-sk-part="seated-leg-right"[^>]*><rect x="17"[^>]*fill="(#[0-9a-f]+)"/.exec(
        figureSvg({ ...BASE, bottom, wheelchair: 1 }, { view: 'full' }),
      )?.[1];
    const skin = pick(FIGURE_SKINS, BASE.skin).hex;
    expect([shin(1), shin(2)]).toEqual([skin, skin]);
    expect(shin(3)).not.toBe(skin);
  });
});

describe('the cheer pose', () => {
  it('the cheer lifts both arms, mirrored, and leaves the rest of the figure as it is (v0.58.0)', () => {
    const rest = figureSvg({ ...BASE, item: 0 }, { view: 'full' });
    const cheer = figureSvg({ ...BASE, item: 0 }, { view: 'full', pose: 'cheer' });
    expect(cheer).toMatch(/data-sk-part="arm-left"[^>]*rotate\(140\)/);
    expect(cheer).toMatch(/data-sk-part="arm-right"[^>]*rotate\(-140\)/);
    // Only the two arms' turns differ.
    expect(
      cheer.replaceAll('rotate(140)', 'rotate(10)').replaceAll('rotate(-140)', 'rotate(-10)'),
    ).toBe(rest);
    // With an item the right hand keeps it, as it does without the cheer.
    const held = figureSvg({ ...BASE, item: 1 }, { view: 'full', pose: 'cheer' });
    expect(held).toMatch(/data-sk-part="arm-left"[^>]*rotate\(140\)/);
    expect(held).toContain('data-sk-part="item"');
    // The bust has no arms.
    expect(figureSvg(BASE, { view: 'bust', pose: 'cheer' })).toBe(
      figureSvg(BASE, { view: 'bust' }),
    );
  });
});

describe('idOf, the drawing code’s names for parts', () => {
  it('gives the id of a part by its key, and throws for a key the list has not', () => {
    expect(idOf(FIGURE_BOTTOMS, 'dungarees')).toBe(4);
    expect(idOf(FIGURE_HEADWEAR, 'headscarf')).toBe(4);
    expect(() => idOf(FIGURE_BOTTOMS, 'kilt')).toThrow(RangeError);
  });

  it('finds every part the drawing names on its own (the modules load only if they exist)', () => {
    for (const [list, keys] of [
      [
        FIGURE_BOTTOMS,
        ['long-trousers', 'short-trousers', 'short-skirt', 'long-skirt', 'dungarees'],
      ],
      [FIGURE_BEARDS, ['stubble', 'moustache', 'goatee', 'full']],
      [FIGURE_GLASSES, ['none', 'round', 'sunglasses']],
      [FIGURE_HEADS, ['oval']],
      [FIGURE_HEADWEAR, ['none', 'headscarf']],
    ] as const) {
      for (const key of keys) expect(() => idOf(list, key)).not.toThrow();
    }
  });
});
