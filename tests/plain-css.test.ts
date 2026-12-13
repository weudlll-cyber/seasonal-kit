/**
 * @file   tests/plain-css.test.ts
 * @brief  The frameless look's CSS keeps its rules: the ball, the caption, the plain list and the
 *         bare panel (v0.55.0, K146 to K149).
 *
 * Responsibility: reads css/ball.css, css/plain.css and css/components.css as text: the ball's label
 *                 is 4.5:1 on all four seasons and the accent in both themes, the sizes are the
 *                 tokens the owner named, nothing moves; the caption's muted text is 4.5:1 on the
 *                 page and the surface; the plain list has no box per row and never breaks a name;
 *                 the bare panel takes off the same things as `ResultFrame frameless`.
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readTokens, tokenValue } from '../scripts/css-tokens.mjs';
import { contrast, parseColour } from '../scripts/contrast.mjs';

const read = (file: string): string =>
  readFileSync(new URL(`../css/${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = readTokens(readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8'));
const ball = read('ball.css');
const plain = read('plain.css');
const components = read('components.css');
const frameless = read('frames-frameless.css');

// The declarations of the first rule whose selector is exactly `selector`.
function rule(css: string, selector: string): string {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`No rule for ${selector}`);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
}

// A colour token's value in a theme, one `var()` alias followed.
function colour(theme: 'light' | 'dark', name: string): ReturnType<typeof parseColour> {
  const value = tokenValue(tokens, theme, name) ?? '';
  const alias = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  return parseColour(alias === undefined ? value : (tokenValue(tokens, theme, alias) ?? ''));
}

describe('the glossy ball (K146)', () => {
  const tones = ['spring', 'summer', 'autumn', 'winter', 'accent'];

  it('has its label 4.5:1 or more on all four seasons and the accent, in both themes', () => {
    expect(rule(ball, '.sk-ball')).toContain('color: var(--sk-color-on-season);');
    for (const theme of ['light', 'dark'] as const) {
      for (const tone of tones) {
        const ratio = contrast(
          colour(theme, '--sk-color-on-season'),
          colour(theme, `--sk-color-${tone}`),
        );
        expect(ratio, `${theme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('has its label 4.5:1 or more on the white disc too, and no tone can go without a rule', () => {
    expect(contrast(colour('light', '--sk-color-on-season'), [255, 255, 255, 1])).toBeGreaterThan(
      4.5,
    );
    for (const tone of tones) expect(ball).toContain(`[data-sk-tone='${tone}']`);
  });

  it('has the three sizes of the brief as tokens, the small one 24 px on a phone, fitted', () => {
    expect(ball).toContain('--sk-ball-size-large: calc(var(--fit, 1) * 6.25rem);');
    expect(ball).toContain('--sk-ball-size-medium: calc(var(--fit, 1) * 3.25rem);');
    expect(ball).toContain('--sk-ball-size-small: calc(var(--fit, 1) * 2.25rem);');
    expect(ball).toMatch(
      /:root:where\(\[data-sk-under-600\]\) \{\s*--sk-ball-size-small: calc\(var\(--fit, 1\) \* 1\.5rem\);/,
    );
  });

  it('has a highlight, a darker edge and a shadow, and no motion of its own', () => {
    const body = rule(ball, '.sk-ball');
    expect(body).toContain('rgb(255 255 255 / 85%)');
    expect(body).toContain('#000 38%');
    expect(body).toContain('box-shadow:');
    expect(ball).not.toMatch(/animation|transition|@keyframes|transform/);
  });
});

describe('the caption (K147)', () => {
  it('is small, bold, uppercase and letter-spaced, in the muted text colour', () => {
    const body = rule(plain, '.sk-caption');
    expect(body).toContain('text-transform: uppercase;');
    expect(body).toContain('font-weight: var(--sk-font-weight-strong);');
    expect(plain).toContain('--sk-caption-color: var(--sk-color-text-muted);');
    expect(plain).toContain('--sk-caption-letter-spacing: 0.1em;');
    expect(plain).toMatch(/--sk-caption-size: max\(var\(--sk-floor-text, 14px\)/);
  });

  it('has its muted text 4.5:1 or more on the page, the surface and the second surface', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const ground of ['--sk-color-background', '--sk-color-surface']) {
        const ratio = contrast(colour(theme, '--sk-color-text-muted'), colour(theme, ground));
        expect(ratio, `${theme} ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('the plain list (K148)', () => {
  it('has the dense pitch of Bingo (24 px rows, 2 px apart) and a normal pitch as tokens', () => {
    expect(plain).toContain('--sk-list-row-height-dense: 1.5rem;');
    expect(plain).toContain('--sk-list-row-gap-dense: 2px;');
    expect(plain).toContain('--sk-list-row-height: 2.25rem;');
    expect(rule(plain, '.sk-plain-list--dense')).toContain('var(--sk-list-row-height-dense)');
  });

  it('draws no box: no border but the thin divider above every row after the first', () => {
    const box = /^\s*(border|background|box-shadow)[\w-]*:/m;
    expect(rule(plain, '.sk-plain-list > li')).not.toMatch(box);
    expect(rule(plain, '.sk-plain-list > li + li')).toContain('border-top: 1px solid');
    expect(rule(plain, '.sk-plain-list')).not.toMatch(box);
  });

  it('breaks a name only where its word cannot fit a line: no hyphens, no ellipsis (K177)', () => {
    const row = rule(plain, '.sk-plain-list > li');
    expect(row).toContain('overflow-wrap: normal;');
    expect(row).toContain('word-break: normal;');
    expect(row).toContain('hyphens: none;');
    expect(rule(plain, '.sk-plain-list > li > *')).toContain('overflow-wrap: break-word;');
    expect(rule(plain, '.sk-plain-list')).toContain('grid-template-columns: minmax(0, 1fr);');
    expect(plain).not.toMatch(/text-overflow|overflow-wrap: anywhere|word-break: break/);
  });
});

describe('lists in prose (v0.56.0)', () => {
  const prose = ':not([class], [role]):not(nav *)';

  it('keep disc, circle and decimal markers, with room, in the text’s colour', () => {
    expect(rule(plain, `ul${prose}`)).toContain('list-style: disc outside;');
    expect(rule(plain, `ul${prose} ul:not([class], [role])`)).toContain('list-style-type: circle;');
    expect(rule(plain, `ol${prose}`)).toContain('list-style: decimal outside;');
    expect(rule(plain, `:is(ul, ol)${prose}`)).toContain('padding-inline-start: 1.5em;');
    expect(rule(plain, `:is(ul, ol)${prose} > li::marker`)).toContain('color: currentcolor;');
  });

  it('leave a list with a class alone: the plain list still has none', () => {
    // Every rule that sets a marker names each list with the guard.
    const marking = [...plain.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) =>
      /list-style[\w-]*: (disc|circle|decimal)/.test(m[2] ?? ''),
    );
    expect(marking).toHaveLength(3);
    for (const [, selector = ''] of marking) {
      const named = selector.replaceAll(':is(ul, ol)', 'X');
      for (const at of named.matchAll(/\b(ul|ol)\b/g)) {
        expect(named.slice(at.index), selector).toMatch(/^(ul|ol):not\(\[class\], \[role\]\)/);
      }
    }
    expect(rule(plain, '.sk-plain-list')).toContain('list-style: none;');
  });
});

describe('the bare panel (K149)', () => {
  const take = (body: string): string[] =>
    [
      ...body.matchAll(/(padding-inline|border|border-radius|background|box-shadow): ([^;]+);/g),
    ].map((m) => `${m[1] ?? ''}: ${m[2] ?? ''}`);

  it('takes off the border, ground, radius, shadow and side padding, after --inset', () => {
    expect(take(rule(components, '.sk-panel--bare')).sort()).toEqual(
      [
        'padding-inline: 0',
        'border: 0',
        'border-radius: 0',
        'background: none',
        'box-shadow: none',
      ].sort(),
    );
    expect(components.indexOf('.sk-panel--bare {')).toBeGreaterThan(
      components.indexOf('.sk-panel--inset {'),
    );
  });

  it('looks as ResultFrame frameless does: the same border, radius, ground and side padding', () => {
    const result = take(frameless);
    const bare = take(rule(components, '.sk-panel--bare'));
    for (const line of result) expect(bare).toContain(line);
  });

  it('leaves the framed panel as it was: its own rule keeps the border, ground and radius', () => {
    const framed = rule(components, '.sk-panel');
    expect(framed).toContain('border: 1px solid var(--sk-color-border);');
    expect(framed).toContain('border-radius: var(--sk-radius-card);');
    expect(framed).toContain('background: var(--sk-color-card);');
  });
});
