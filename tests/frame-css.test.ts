/**
 * @file   tests/frame-css.test.ts
 * @brief  What the step badge's and the season icon's stylesheets say.
 *
 * Responsibility: the stylesheet text these parts rely on, in one place and read the one way
 *                 (tests/css.ts): the step chip's size in steps.css (imported by header.css) and the one-colour
 *                 season icon. The component tests keep to what the parts render.
 * Depends on:     vitest, ./css
 * Source:         new in the kit; the stylesheet assertions of stepBadges.test.tsx and seasonIcon.test.tsx, moved
 *                 with their assertions kept (audit 08-16); the result frame's went with it (step B, K371).
 */
import { describe, expect, it } from 'vitest';

import { sheet } from './css.js';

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
