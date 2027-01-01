/**
 * @file   tests/css-vars.test.ts
 * @brief  Every custom property the kit's CSS reads is the kit's own: a token of css/tokens.css,
 *         an `--sk-` property, or the screen's scale `--fit`.
 *
 * Responsibility: a shared stylesheet never depends on a single game's token, so it looks the
 *                 same in every game that imports css/tokens.css. Each `--sk-` property read is
 *                 also defined somewhere in css/, or set by a component of src/react at run time, or
 *                 a property a game sets on purpose (`setByGames`).
 * Depends on:     vitest, node:fs, ../scripts/css-tokens.mjs
 * Source:         new in the kit.
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readTokens } from '../scripts/css-tokens.mjs';

const dir = new URL('../css/', import.meta.url);
const sheets = readdirSync(dir).filter((f) => f.endsWith('.css'));
const text = (file: string): string =>
  readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = readTokens(text('tokens.css')).light;
// A property the kit's own code sets at run time (DockedScreen's `--sk-visible-height`, read by
// dock.css since v0.17.0; the placings' `--sk-places-min` from useLeastRows.ts, since v0.50.1) is
// defined too: its name is a string in a component or hook of src/react, or (since v0.60.0, the page's
// fit `--sk-fit-page` of src/fitPage.ts) in a module of src.
const codeDirs = [new URL('../src/react/', import.meta.url), new URL('../src/', import.meta.url)];
const setByCode = codeDirs.flatMap((dir) =>
  readdirSync(dir)
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'))
    .flatMap((f) =>
      [...readFileSync(new URL(f, dir), 'utf8').matchAll(/'(--sk-[\w-]+)'/g)].map((m) => m[1]),
    ),
);
// A property a game sets on purpose, read by the kit with its own fallback: the docked chat strip's
// height in a short window (since v0.54.0, K142, deprecated) and at every desktop height (since v0.58.0,
// K159), and the shadow a game puts on its viewer's row, which the pinned copy shows in front of the kit's
// edge cover (since v0.66.6, K202).
// The foot shadow's height (`@property` in scroll-box.css, K261) is set by a game to 0 on a box that is no list.
// The own row's top offset (`--sk-own-top`, scroll-box.css, K261) is set by a game whose table holds a head at the top.
// The shadow a game gives its own row instead of a `box-shadow` of its own (`--sk-own-shadow`, K292): the kit
// composes it with the plate that hides the row's neighbours, so a game's bar stays while the row is held.
// The ground a game gives one panel (`--sk-panel-ground`, components.css, K370), read with a fallback to the look's own token.
// The gap after a banner that has a line after it (`--sk-banner-gap`, blocks.css, K354), read with a fallback to a token.
const setByGames = [
  '--sk-banner-gap',
  '--sk-dock-strip-height',
  '--sk-list-shadow-height',
  '--sk-own-top',
  '--sk-panel-ground',
  '--sk-own-shadow',
];
const defined = new Set([
  ...setByGames,
  ...sheets.flatMap((f) => [...text(f).matchAll(/(--sk-[\w-]+)\s*:/g)].map((m) => m[1])),
  ...setByCode,
]);

describe('the custom properties the kit reads', () => {
  it.each(sheets)('%s reads only kit properties', (file) => {
    const read = [...text(file).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1] ?? '');
    const foreign = read.filter(
      (name) => !(tokens.has(name) || name === '--fit' || defined.has(name)),
    );
    expect(foreign).toEqual([]);
  });
});
