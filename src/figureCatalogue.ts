/**
 * @file   src/figureCatalogue.ts
 * @brief  The player figure's catalogue: every part with a stable numeric id and an English name
 *         (K153).
 *
 * Responsibility: one list per family (body shape, bottom, top pattern, head shape, expression,
 *                 skin tone, hair, beard, glasses, headwear, wheelchair, held item) and the colour
 *                 tables (16 clothing colours shared by top, bottom and headwear; 11 hair colours;
 *                 8 skin tones, each with the face-line colour that contrasts on it). Ids are
 *                 APPEND-ONLY: an id is never renumbered or reused, so a stored figure stays valid;
 *                 a new part gets the next id. No gender is ever asked or stored: the bottom is
 *                 chosen directly. `FIGURE_FIELDS` is the order of the code (./figureCode).
 *                 Pure data, runs in browsers and in Node.
 * Source:         new in the kit (owner decisions of 2026-12-07, K153).
 */

export interface FigurePart {
  // Stable, append-only id.
  readonly id: number;
  // Stable lower-case key, for code that names a part ("laugh").
  readonly key: string;
  // English name, for pickers.
  readonly name: string;
}

export interface FigureColour extends FigurePart {
  readonly hex: string;
}

export interface FigureSkin extends FigureColour {
  // The face lines' colour: dark on light tones, light on dark ones (3:1 or more, tested).
  readonly line: string;
}

type Row = readonly [number, string, string];

const parts = (rows: readonly Row[]): readonly FigurePart[] =>
  rows.map(([id, key, name]) => ({ id, key, name }));

const colours = (rows: readonly (readonly [number, string, string, string])[]) =>
  rows.map(([id, key, name, hex]): FigureColour => ({ id, key, name, hex }));

// The id of the part with this key, for the drawing code that treats one part on its own (a skirt's hem,
// a goatee): the code names the part, the catalogue keeps its number. A key that is not in the list throws,
// when the module loads, so a renamed part cannot leave the drawing without one.
export function idOf(list: readonly FigurePart[], key: string): number {
  const found = list.find((part) => part.key === key);
  if (found === undefined) throw new RangeError(`No figure part "${key}"`);
  return found.id;
}

export const FIGURE_BODIES = parts([
  [0, 'slim', 'Slim'],
  [1, 'broad', 'Broad'],
]);

export const FIGURE_BOTTOMS = parts([
  [0, 'long-trousers', 'Long trousers'],
  [1, 'short-trousers', 'Short trousers'],
  [2, 'short-skirt', 'Short skirt'],
  [3, 'long-skirt', 'Long skirt'],
  [4, 'dungarees', 'Dungarees'],
]);

export const FIGURE_PATTERNS = parts([
  [0, 'plain', 'Plain'],
  [1, 'horizontal-stripes', 'Horizontal stripes'],
  [2, 'vertical-stripes', 'Vertical stripes'],
  [3, 'checks', 'Checks'],
  [4, 'dots', 'Dots'],
]);

export const FIGURE_HEADS = parts([
  [0, 'round', 'Round'],
  [1, 'oval', 'Oval'],
]);

export const FIGURE_EXPRESSIONS = parts([
  [0, 'smile', 'Smile'],
  [1, 'laugh', 'Laugh'],
  [2, 'wink', 'Wink'],
  [3, 'cool', 'Cool'],
]);

// The keys an `expression` override takes (a game shows "laugh" when the player wins).
export type FigureExpression = 'smile' | 'laugh' | 'wink' | 'cool';

export const FIGURE_HAIRS = parts([
  [0, 'none', 'None'],
  [1, 'buzz', 'Buzz cut'],
  [2, 'short', 'Short'],
  [3, 'side-part', 'Side part'],
  [4, 'spiky', 'Spiky'],
  [5, 'curly', 'Curly'],
  [6, 'long-straight', 'Long straight'],
  [7, 'ponytail', 'Ponytail'],
  [8, 'bun', 'Bun'],
  [9, 'braids', 'Braids'],
]);

export const FIGURE_BEARDS = parts([
  [0, 'none', 'None'],
  [1, 'stubble', 'Stubble'],
  [2, 'moustache', 'Moustache'],
  [3, 'goatee', 'Goatee'],
  [4, 'full', 'Full beard'],
]);

export const FIGURE_GLASSES = parts([
  [0, 'none', 'None'],
  [1, 'round', 'Round'],
  [2, 'square', 'Square'],
  [3, 'sunglasses', 'Sunglasses'],
]);

export const FIGURE_HEADWEAR = parts([
  [0, 'none', 'None'],
  [1, 'cap', 'Cap'],
  [2, 'beanie', 'Beanie'],
  [3, 'hat', 'Hat'],
  [4, 'headscarf', 'Headscarf'],
  [5, 'turban', 'Turban'],
]);

export const FIGURE_WHEELCHAIRS = parts([
  [0, 'no', 'No wheelchair'],
  [1, 'yes', 'Wheelchair'],
]);

export const FIGURE_ITEMS = parts([
  [0, 'none', 'None'],
  [1, 'bottle', 'Bottle'],
  [2, 'flowers', 'Flower bouquet'],
  [3, 'balloon', 'Balloon'],
  [4, 'ice-cream', 'Ice cream cone'],
  [5, 'trophy', 'Trophy'],
  [6, 'umbrella', 'Umbrella'],
  [7, 'coffee', 'Coffee cup'],
  [8, 'book', 'Book'],
  [9, 'phone', 'Phone'],
  [10, 'guitar', 'Guitar'],
  [11, 'pizza', 'Pizza slice'],
  [12, 'pretzel', 'Pretzel'],
  [13, 'flag', 'Flag'],
  [14, 'gift', 'Gift box'],
  [15, 'party-horn', 'Party horn'],
  [16, 'snowball', 'Snowball'],
  [17, 'fan', 'Hand fan'],
  [18, 'pumpkin', 'Pumpkin'],
  [19, 'watering-can', 'Watering can'],
  [20, 'bingo-ball', 'Bingo ball'],
  [21, 'dice', 'Dice'],
  [22, 'suitcase', 'Suitcase'],
  [23, 'horseshoe', 'Horseshoe'],
]);

// Clear colours shared by the top (both colours), the bottom and the headwear.
export const FIGURE_CLOTHING = colours([
  [0, 'red', 'Red', '#d63a3a'],
  [1, 'orange', 'Orange', '#ee8a2a'],
  [2, 'yellow', 'Yellow', '#f2c531'],
  [3, 'lime', 'Lime', '#8cc63f'],
  [4, 'green', 'Green', '#2e9e5b'],
  [5, 'teal', 'Teal', '#1fa3a0'],
  [6, 'sky', 'Sky blue', '#49a7e8'],
  [7, 'blue', 'Blue', '#2f5fd0'],
  [8, 'navy', 'Navy', '#22325e'],
  [9, 'purple', 'Purple', '#7a4cc2'],
  [10, 'pink', 'Pink', '#e76fae'],
  [11, 'brown', 'Brown', '#8a5a3b'],
  [12, 'beige', 'Beige', '#e3d2b0'],
  [13, 'white', 'White', '#f7f7f4'],
  [14, 'grey', 'Grey', '#8d939c'],
  [15, 'black', 'Black', '#26262b'],
]);

export const FIGURE_HAIR_COLOURS = colours([
  [0, 'black', 'Black', '#1f1c1c'],
  [1, 'dark-brown', 'Dark brown', '#3e2a1e'],
  [2, 'brown', 'Brown', '#6b4428'],
  [3, 'auburn', 'Auburn', '#8e3b23'],
  [4, 'red', 'Red', '#c4512a'],
  [5, 'blond', 'Blond', '#e3c06e'],
  [6, 'grey', 'Grey', '#9a9a9a'],
  [7, 'white', 'White', '#eeeeec'],
  [8, 'blue', 'Blue', '#3a6fd8'],
  [9, 'pink', 'Pink', '#ee7fb8'],
  [10, 'green', 'Green', '#3fae6a'],
]);

// The owner's eight tones (2026-12-07); "Olive" was made a real olive the same day (a muted,
// slightly greenish golden brown, apart from Golden and Tan). Dark lines on the five lighter
// tones, light lines on the three darker ones.
const DARK_LINE = '#2b1d16';
const LIGHT_LINE = '#fbefe6';

export const FIGURE_SKINS: readonly FigureSkin[] = [
  { id: 0, key: 'very-light', name: 'Very light', hex: '#f6d7c3', line: DARK_LINE },
  { id: 1, key: 'light', name: 'Light', hex: '#efc28f', line: DARK_LINE },
  { id: 2, key: 'golden', name: 'Golden', hex: '#e0b47a', line: DARK_LINE },
  { id: 3, key: 'olive', name: 'Olive', hex: '#b09a62', line: DARK_LINE },
  { id: 4, key: 'tan', name: 'Tan', hex: '#b07a4f', line: DARK_LINE },
  { id: 5, key: 'brown', name: 'Brown', hex: '#8d5a37', line: LIGHT_LINE },
  { id: 6, key: 'dark-brown', name: 'Dark brown', hex: '#6b4026', line: LIGHT_LINE },
  { id: 7, key: 'very-dark', name: 'Very dark', hex: '#4a2e1e', line: LIGHT_LINE },
];

// One stored figure: an id from each family.
export interface FigureSpec {
  readonly body: number;
  readonly bottom: number;
  readonly bottomColour: number;
  readonly pattern: number;
  readonly topColour: number;
  // The pattern's second colour (plain uses the base only).
  readonly topSecondColour: number;
  readonly head: number;
  readonly expression: number;
  readonly skin: number;
  readonly hair: number;
  readonly hairColour: number;
  readonly beard: number;
  readonly glasses: number;
  readonly headwear: number;
  readonly headwearColour: number;
  readonly wheelchair: number;
  readonly item: number;
}

// The code's fields in order, each with its family and its width in base-36 characters. A new
// field or a wider one is a new code version, never a change of this one.
export const FIGURE_FIELDS: readonly (readonly [keyof FigureSpec, readonly FigurePart[], 1 | 2])[] =
  [
    ['body', FIGURE_BODIES, 1],
    ['bottom', FIGURE_BOTTOMS, 1],
    ['bottomColour', FIGURE_CLOTHING, 1],
    ['pattern', FIGURE_PATTERNS, 1],
    ['topColour', FIGURE_CLOTHING, 1],
    ['topSecondColour', FIGURE_CLOTHING, 1],
    ['head', FIGURE_HEADS, 1],
    ['expression', FIGURE_EXPRESSIONS, 1],
    ['skin', FIGURE_SKINS, 1],
    ['hair', FIGURE_HAIRS, 1],
    ['hairColour', FIGURE_HAIR_COLOURS, 1],
    ['beard', FIGURE_BEARDS, 1],
    ['glasses', FIGURE_GLASSES, 1],
    ['headwear', FIGURE_HEADWEAR, 1],
    ['headwearColour', FIGURE_CLOTHING, 1],
    ['wheelchair', FIGURE_WHEELCHAIRS, 1],
    ['item', FIGURE_ITEMS, 2],
  ];

// The part with this id, or undefined (a lookup, never an index that could be out of range).
export function figurePart<T extends FigurePart>(family: readonly T[], id: number): T | undefined {
  return family.find((p) => p.id === id);
}
