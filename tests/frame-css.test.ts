/**
 * @file   tests/frame-css.test.ts
 * @brief  What the result frame's, the step badge's and the season icon's stylesheets say.
 *
 * Responsibility: the stylesheet text these parts rely on, in one place and read the one way
 *                 (tests/css.ts): the panel's wrapping rules, the frameless variant (no card, no
 *                 height or grid, last in frames.css), the step chip's size in steps.css (imported
 *                 by header.css) and the one-colour season icon. The component tests keep to what
 *                 the parts render.
 * Depends on:     vitest, ./css
 * Source:         new in the kit; the stylesheet assertions of src/react/resultPanel.test.tsx,
 *                 resultFrameless.test.tsx, stepBadges.test.tsx and seasonIcon.test.tsx, moved
 *                 with their assertions kept (audit 08-16).
 */
import { describe, expect, it } from 'vitest';

import { rule, sheet } from './css.js';

describe('the result as a panel', () => {
  it('gives the panel no one-screen first part and never breaks a name inside', () => {
    // The frame's rules are in frames.css and, since v0.67.1, in the base sheet it imports first.
    const css = sheet('frames-base.css', 'frames.css');
    expect(rule(css, ".sk-result[data-sk-variant='panel']")).toContain('overflow-wrap: normal');
    expect(rule(css, ".sk-result[data-sk-variant='panel'] .sk-result-first")).toContain(
      'height: auto',
    );
    // A page wraps at spaces (v0.64.0, K177); where a word runs wide it breaks anywhere.
    expect(rule(css, '.sk-result')).toContain('overflow-wrap: break-word');
    expect(rule(css, '.sk-result[data-sk-wide]')).toContain('overflow-wrap: anywhere');
  });
});

describe('the result frame’s reveal', () => {
  it('lets its content be as high as itself where the box has no height, in WebKit too', () => {
    // `flex: 1` is a basis of 0%, which WebKit takes for 0 in a box with no height of its own: the nightly
    // WebKit run found the content standing over the first part's end (wrapped-list at 32 px).
    const css = sheet('frames-base.css');
    expect(rule(css, '.sk-result-reveal > *')).toContain('flex: 1 1 auto;');
    expect(rule(css, '.sk-result-reveal > *')).not.toMatch(/flex: 1;|0%/);
  });
});

describe('the frameless result', () => {
  it('takes the card from every part and changes no height or grid', () => {
    const css = sheet('frames-frameless.css');
    expect(css).toContain(
      "[data-sk-frame='none'] :is(.sk-result-first, .sk-result-middle, .sk-result-more)",
    );
    for (const declaration of ['border: 0;', 'border-radius: 0;', 'background: none;']) {
      expect(css).toContain(declaration);
    }
    expect(css).toContain('padding-inline: 0;');
    expect(css).not.toMatch(/height|grid|margin|min-/);
  });

  it('comes after the dense variant in frames.css, so it wins at the same specificity', () => {
    const frames = sheet('frames.css');
    expect(frames.indexOf("@import './frames-frameless.css';")).toBeGreaterThan(
      frames.indexOf("@import './frames-dense.css';"),
    );
  });
});

describe('the step badge and the season icon', () => {
  it('has the step chip in the header’s stylesheet, so the chip keeps its look', () => {
    expect(sheet('header.css')).toContain("@import './steps.css';");
    expect(sheet('steps.css')).toMatch(/\.sk-step \{[^}]*var\(--sk-step-icon, 1\.25rem\)/);
  });

  it('draws the one-colour season icon in the text’s colour, and no picture', () => {
    const css = sheet('seasons.css');
    expect(css).toMatch(/\[data-sk-mono\] \{[^}]*background-color: currentColor/);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      expect(css).toContain(
        `[data-sk-mono][data-sk-season='${season}'] {\n  background-image: none;`,
      );
    }
  });
});
