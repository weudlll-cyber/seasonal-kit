/**
 * @file   tests/css-literals.test.ts
 * @brief  The kit's own CSS names no literal colour outside css/tokens.css, except two it
 *         documents; a literal would not follow a theme or a token (HANDBOOK, "How a Seasonal
 *         game looks").
 *
 * Responsibility: every `#hex`, `rgb()`, `rgba()` and `hsl()` in css/*.css other than tokens.css
 *                 is a finding, unless its line is in ALLOWED with its reason: the glossy ball's white and black shading, the phone dock's
 *                 drop shadow (a black shadow, no palette colour); the unread badge's text on the
 *                 accent is the kit's `--sk-color-on-season` since K266. The season's
 *                 colours in motion.css come from `--sk-color-autumn`. A game's own CSS is the
 *                 game's to check; this test is the kit's own.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (night audit 2026-11-25).
 */
import { readFileSync, readdirSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const dir = new URL('../css/', import.meta.url);
const sheets = readdirSync(dir).filter((f) => f.endsWith('.css') && f !== 'tokens.css');
const LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;

// A literal that stays, with its reason: file, then the declaration.
const ALLOWED = new Map([
  // The medal colours (K323) are the Ranking block's own tokens, light and dark: no palette colour of the website's
  // master stands for gold, silver and bronze (css/tokens.css mirrors that master and is never edited here).
  [
    'ranking.css',
    [
      '--sk-medal-1: #a87500;',
      '--sk-medal-2: #6f7885;',
      '--sk-medal-3: #9c5a24;',
      '--sk-medal-1: #f2c14e;',
      '--sk-medal-2: #b8c0cc;',
      '--sk-medal-3: #d68c55;',
    ],
  ],
  ['dock.css', ['box-shadow: 0 -8px 24px rgb(0 0 0 / 18%);']],
  // The glossy ball's shading is white light and black shade over the colour a game gives it
  // (v0.55.0, K146), no palette colour.
  [
    'ball.css',
    [
      '--sk-ball-light: radial-gradient(ellipse 34% 24% at 31% 22%, rgb(255 255 255 / 85%), transparent);',
      'color-mix(in srgb, var(--sk-ball-tone), #fff 45%),',
      'color-mix(in srgb, var(--sk-ball-tone), #000 38%)',
      '0 0.18em 0.45em rgb(0 0 0 / 32%),',
      'inset -0.08em -0.14em 0.28em rgb(0 0 0 / 28%);',
      '--sk-ball-disc: radial-gradient(circle at 50% 52%, #fff 66%, transparent 67.5%);',
    ],
  ],
]);

describe('literal colours in the kit CSS', () => {
  it.each(sheets)('%s names no colour literal but the documented ones', (file) => {
    const text = readFileSync(new URL(file, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const found = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => LITERAL.test(l) && !(ALLOWED.get(file) ?? []).includes(l));
    expect(found).toEqual([]);
  });

  it('every allowed literal is still there (the list does not outlive its lines)', () => {
    for (const [file, lines] of ALLOWED) {
      const text = readFileSync(new URL(file, dir), 'utf8');
      for (const line of lines) expect(text).toContain(line);
    }
  });

  it('writes the unread badge’s text in the kit’s on-season colour, on the accent (K266)', () => {
    const bar = readFileSync(new URL('dock-bar.css', dir), 'utf8');
    const badge = /\.sk-chat-bar-badge \{[^}]*\}/.exec(bar)?.[0] ?? '';
    expect(badge).toContain('background: var(--sk-color-accent);');
    expect(badge).toContain('color: var(--sk-color-on-season);');
  });
});
