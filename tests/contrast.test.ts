/**
 * @file   tests/contrast.test.ts
 * @brief  The kit's text tokens meet WCAG AA (4.5:1) in both themes; a bad colour fails.
 *
 * Responsibility: scripts/contrast.mjs over css/tokens.css: the text on each season colour, the
 *                 text and muted text on the page, surfaces and card, the solid pill's text —
 *                 light and dark. The check itself is pinned to known ratios and to a sabotaged
 *                 colour, so a broken check cannot pass silently.
 *                 Since v0.53.0 also the scrollbar thumb against its track (K141).
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { readTokens, tokenValue } from '../scripts/css-tokens.mjs';
import {
  contrast,
  contrastFailures,
  focusRingFailures,
  parseColour,
  sidebarColours,
} from '../scripts/contrast.mjs';

const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');

describe('the contrast of the text tokens', () => {
  it('meets AA for every pair in both themes', () => {
    expect(contrastFailures(readTokens(css))).toEqual([]);
  });

  it('fails on a deliberately bad colour, naming the pair and theme', () => {
    const bad = css.replace('--sk-color-text-muted: #b3bcd0;', '--sk-color-text-muted: #3a4466;');
    const failures = contrastFailures(readTokens(bad));
    expect(failures.length).toBeGreaterThan(0);
    expect(failures.every((f) => f.theme === 'dark' && f.text === '--sk-color-text-muted')).toBe(
      true,
    );
  });

  it('fails Summer when the text on the seasons turns grey', () => {
    const bad = css.replace('--sk-color-on-season: #14171c;', '--sk-color-on-season: #5a5a5a;');
    expect(contrastFailures(readTokens(bad)).map((f) => f.background)).toContain(
      '--sk-color-summer',
    );
  });
});

describe('the header’s background and the focus ring (audit B7, DECISIONS K29)', () => {
  const shell = readFileSync(new URL('../css/shell.css', import.meta.url), 'utf8');
  const ring = /--sk-focus-ring:\s*var\((--[\w-]+)\)/.exec(shell)?.[1] ?? 'missing';

  it('checks the header’s whole gradient: every stop and 15 points between, over its base', () => {
    const tokens = readTokens(css);
    // 4 stops: 3 spans of 16 points, and the last stop.
    expect(sidebarColours(tokens, 'light')).toHaveLength(49);
    // The last stop, rgb(4 170 247 / 30%), over #0c1538.
    expect(sidebarColours(tokens, 'dark')[48]?.map(Math.round)).toEqual([10, 66, 113, 1]);
  });

  it('samples between stops, where a blend can be darker than both (v0.10.0 pass, finding 3)', () => {
    const two = readTokens(
      ':root { --sk-color-background: #ffffff; --sk-sidebar-background: linear-gradient(90deg, #ff0000 0%, #00ff00 100%); }',
    );
    expect(sidebarColours(two, 'light')[8]).toEqual([127.5, 127.5, 0, 1]);
  });

  it.each([
    ['an rgba() stop', 'linear-gradient(90deg, rgba(1, 2, 3, 0.5) 0%, #ffffff 100%)'],
    ['an 8-digit hex stop', 'linear-gradient(90deg, #ffffff80 0%, #ffffff 100%)'],
    ['a named colour', 'linear-gradient(90deg, white 0%, #ffffff 100%)'],
    ['no gradient', '#ffffff'],
  ])('refuses %s instead of skipping it (v0.10.0 pass, finding 2)', (_what, value) => {
    const odd = readTokens(
      `:root { --sk-color-background: #ffffff; --sk-sidebar-background: ${value}; }`,
    );
    expect(() => sidebarColours(odd, 'light')).toThrow(/Not a/);
  });

  it('fails muted text on a header stop it cannot be read on', () => {
    const bad = css.replace('#f8d9c2 35%', '#8a8f99 35%');
    const failures = contrastFailures(readTokens(bad));
    // The second stop is the 17th colour across the width.
    expect(failures.map((f) => f.background)).toContain('--sk-sidebar-background point 17');
  });

  it('draws the focus ring at 3:1 or more on every background, light and dark', () => {
    expect(ring).toBe('--sk-color-text');
    expect(focusRingFailures(readTokens(css), ring)).toEqual([]);
  });

  it('fails a ring as faint as the hairline border', () => {
    const failures = focusRingFailures(readTokens(css), '--sk-color-border-strong');
    expect(failures.length).toBeGreaterThan(0);
  });
});

describe('the scrollbar that shows only when needed (K141)', () => {
  const scrollbars = readFileSync(new URL('../css/scrollbars.css', import.meta.url), 'utf8');
  const [thumb, track] = ['--sk-color-text-muted', '--sk-color-surface-2'];

  it('draws its thumb in the muted text colour on the second surface', () => {
    expect(scrollbars).toContain(`scrollbar-color: var(${thumb}) var(${track});`);
  });

  it('keeps the thumb at 3:1 or more against its track in both themes', () => {
    const tokens = readTokens(css);
    for (const theme of ['light', 'dark'] as const) {
      const ratio = contrast(
        parseColour(tokenValue(tokens, theme, thumb) ?? ''),
        parseColour(tokenValue(tokens, theme, track) ?? ''),
      );
      expect(ratio).toBeGreaterThanOrEqual(3);
    }
  });

  it('would fail a thumb as faint as the hairline border', () => {
    const tokens = readTokens(css);
    const ratio = contrast(
      parseColour(tokenValue(tokens, 'light', '--sk-color-border-strong') ?? ''),
      parseColour(tokenValue(tokens, 'light', track) ?? ''),
    );
    expect(ratio).toBeLessThan(3);
  });
});

describe('the "More below" words (K143, K170)', () => {
  const sign = readFileSync(new URL('../css/scroll-box.css', import.meta.url), 'utf8');
  const rule = sign.slice(sign.indexOf("[data-sk-more='true']:not([data-sk-edge='cut'])::after {"));

  it('is an overlay with no ground of its own (K220): no border, no colour, a blurred band', () => {
    expect(sign).not.toContain('border-bottom: var(--sk-scroll-fade-height)');
    const declarations = rule.slice(0, rule.indexOf('}')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(declarations).not.toMatch(/^\s*border[\w-]*:/m);
    // A colour of its own is the pale rectangle on a gradient or a dark panel.
    expect(declarations).not.toMatch(/^\s*background[\w-]*:/m);
    // The blur is on the layer behind it (K226), not on the words' own strip.
    expect(declarations).not.toContain('backdrop-filter');
    const layer = sign.slice(
      sign.indexOf("[data-sk-more='true']:not([data-sk-edge='cut'])::before {"),
    );
    expect(layer.slice(0, layer.indexOf('}'))).toContain('backdrop-filter: blur(');
  });

  it('has its words 4.5:1 or more on the page, the surface and the card in both themes', () => {
    expect(rule).toContain('color: color-mix(in srgb, currentColor 85%, transparent);');
    const tokens = readTokens(css);
    for (const theme of ['light', 'dark'] as const) {
      for (const ground of ['--sk-color-background', '--sk-color-surface']) {
        const ratio = contrast(
          parseColour(tokenValue(tokens, theme, '--sk-color-text') ?? ''),
          parseColour(tokenValue(tokens, theme, ground) ?? ''),
        );
        // The words are the text colour at 85 %: a ratio of 6 or more leaves them above 4.5 once softened.
        expect(ratio, `${theme} ${ground}`).toBeGreaterThanOrEqual(6);
      }
    }
  });
});

describe('the WCAG arithmetic', () => {
  it('gives the known ratios', () => {
    expect(contrast(parseColour('#000000'), parseColour('#ffffff'))).toBeCloseTo(21, 5);
    expect(contrast(parseColour('#14171c'), parseColour('#e06e22'))).toBeCloseTo(5.49, 2);
  });

  it('reads rgb() with and without alpha, and refuses anything else', () => {
    expect(parseColour('rgb(16 26 66 / 72%)')).toEqual([16, 26, 66, 0.72]);
    expect(parseColour('rgb(1 2 3)')).toEqual([1, 2, 3, 1]);
    expect(() => parseColour('var(--x)')).toThrow(/Not a colour/);
  });
});

describe('a dark ground in a page of either theme (K232)', () => {
  const block = /\[data-sk-ground='dark'\] \{([^}]*)\}/.exec(css)?.[1] ?? '';
  const ground = new Map(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]),
  );
  const dark = readTokens(css).dark;

  it('sets the dark theme’s own value for every token it names, so the two cannot drift', () => {
    expect(ground.size).toBeGreaterThan(5);
    for (const [name, value] of ground) expect(dark.get(name)).toBe(value);
  });

  it('reads 4.5:1 for text and muted text, and 3:1 for the marks, on the dark ground', () => {
    const on = parseColour(dark.get('--sk-color-background') ?? '');
    for (const text of ['--sk-color-text', '--sk-color-text-muted']) {
      expect(contrast(parseColour(ground.get(text) ?? ''), on)).toBeGreaterThanOrEqual(4.5);
    }
    for (const mark of ['--sk-color-danger', '--sk-color-success', '--sk-color-border-strong']) {
      expect(contrast(parseColour(ground.get(mark) ?? ''), on)).toBeGreaterThanOrEqual(3);
    }
  });
});
