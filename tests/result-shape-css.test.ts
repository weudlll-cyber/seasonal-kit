/**
 * @file   tests/result-shape-css.test.ts
 * @brief  css/frames.css lays the result out without a reveal in one column, styles the
 *         middle card as the "more" card (v0.15.0), and lets the first part grow where the text is
 *         large for the place (v0.47.0).
 *
 * Responsibility: the rule for `data-sk-reveal='none'` has one column and the head and places
 *                 areas only, and comes after the desktop media block, so on a wide screen it
 *                 wins over the two-column rule (equal specificity, the later one). The middle
 *                 card shares the "more" card's rule, so both look alike. The two-column rule
 *                 for a result with a reveal is unchanged. The result is a size container and, last
 *                 in the file, a container query in rem (with a px minimum, so it never applies at
 *                 100 %) gives its first part `height: auto`; the browser measures it at 200 %
 *                 (showcase/large.spec.ts). In the phone view the docked screen's result frame has
 *                 `auto` rows from the top, after the rule that gave its first row the room. The placings
 *                 box has no `gap` (a margin keeps its header and rows apart), so the foot shadow, the
 *                 last item of its grid, takes no room.
 * Depends on:     vitest, node:fs
 * Source:         docs/concepts/result-frame.md (points 1 and 2).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// The frame's rules are in frames.css and, since v0.67.1, in the base sheet it imports first.
const css = ['frames-base.css', 'frames.css']
  .map((file) => readFileSync(new URL(`../css/${file}`, import.meta.url), 'utf8'))
  .join('\n')
  .replace(/\/\*[\s\S]*?\*\//g, '');

describe('the result without a reveal', () => {
  const rule = /\.sk-result\[data-sk-reveal='none'\] \.sk-result-first\s*\{([^}]*)\}/.exec(css);

  it('is one column of head and places', () => {
    expect(rule).not.toBeNull();
    const body = rule?.[1] ?? '';
    expect(body).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\);/);
    expect(body).toMatch(/grid-template-areas:\s*'head' 'places';/);
  });

  it('comes after the desktop two-column rule, so it wins at equal specificity', () => {
    const desktop = css.indexOf(':where(html[data-sk-two-columns]) .sk-result-first {');
    expect(desktop).toBeGreaterThan(-1);
    expect(css.indexOf("[data-sk-reveal='none']")).toBeGreaterThan(css.indexOf('\n}\n', desktop));
  });

  it('leaves the two-column rule of a result with a reveal as it was', () => {
    expect(css).toMatch(
      /:where\(html\[data-sk-two-columns\]\) \.sk-result-first\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\) minmax\(20rem,\s*28rem\);/,
    );
  });
});

describe('the docked result frame in the phone view', () => {
  // The first part is as high as its content there; the frame's room goes after its last part, never between.
  const rule =
    /html\[data-sk-view='phone'\] \.sk-docked-main > \.sk-result\s*\{([^}]*)\}/.exec(css)?.[1] ??
    '';

  it('has auto rows that start at the top, so no row holds the room between two parts', () => {
    expect(rule).toMatch(/grid-template-rows:\s*auto;/);
    expect(rule).toMatch(/align-content:\s*start;/);
  });

  it('comes after the rule that gave the first row the room', () => {
    const room = css.indexOf(
      '.sk-docked-main > .sk-result {\n  grid-template-rows: minmax(0, 1fr);',
    );
    expect(room).toBeGreaterThan(-1);
    expect(
      css.indexOf("html[data-sk-view='phone'] .sk-docked-main > .sk-result {"),
    ).toBeGreaterThan(room);
  });
});

describe('the placings box', () => {
  // The foot shadow is a last grid item of the box (css/scroll-box.css): a `gap` would put 8 px before it.
  const box = /\.sk-result-places\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';

  it('is a grid without a gap, so the foot shadow takes no room', () => {
    expect(box).toMatch(/display:\s*grid;/);
    expect(box).not.toMatch(/\bgap\s*:/);
  });

  it('keeps the space between its header and its rows as a margin', () => {
    expect(css).toMatch(
      /\.sk-result-places > \* \+ \*\s*\{\s*margin-top:\s*var\(--sk-space-1\);\s*\}/,
    );
  });
});

describe('the middle card', () => {
  it('is styled with the more card, and both with the first part: one card rule for the three', () => {
    expect(css).toMatch(
      /\.sk-result-first,\s*\.sk-result-middle,\s*\.sk-result-more\s*\{[^}]*border-radius/,
    );
    // The card's chrome is written once: no other rule of the three repeats it.
    const result = css.slice(css.indexOf('.sk-result {'));
    expect(result.match(/border-radius:\s*var\(--sk-radius-card\)/g)).toHaveLength(1);
  });
});

describe('the first part at large text in a narrow place (BACKLOG 73)', () => {
  // The rules that let the first part grow: one for a narrow result at any text size, one for a
  // result at large text (the mark of ../src/viewMarks.ts, no px minimum).
  const narrow =
    /@container sk-result \(max-width: [\d.]+rem\)\s*\{\s*\.sk-result-first\s*\{\s*height:\s*auto;/;
  const large =
    /@container sk-result \(max-width: [\d.]+rem\)\s*\{\s*:where\(html\[data-sk-large-text\]\) \.sk-result-first\s*\{\s*height:\s*auto;/;

  it('asks the result in rem, and the large-text one reads the mark, not a px minimum', () => {
    expect(css).toMatch(/\.sk-result\s*\{[^}]*container:\s*sk-result \/ inline-size;/);
    expect(css).toMatch(narrow);
    expect(css).toMatch(large);
    expect(css).not.toMatch(/@container sk-result[^{]*px/);
  });

  it('come after the fixed height, so they win at equal specificity', () => {
    const fixed = css.indexOf('height: calc(100dvh - var(--sk-result-top))');
    expect(css.search(narrow)).toBeGreaterThan(fixed);
    expect(css.search(large)).toBeGreaterThan(css.search(narrow));
  });
});
