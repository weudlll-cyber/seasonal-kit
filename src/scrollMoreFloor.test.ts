// @vitest-environment jsdom
/**
 * @file   src/scrollMoreFloor.test.ts
 * @brief  Which scrolling box takes the kit's least height (BACKLOG 165).
 *
 * Responsibility: only a box with no least height of its own takes it, only where it still scrolls
 *                 with it, and `floorIsOff` says when the mark no longer fits.
 * Depends on:     vitest, ./scrollMore
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { floorIsOff, keepFloor } from './scrollMore.js';

function box(minHeight = ''): HTMLElement {
  const made = document.createElement('div');
  made.style.minHeight = minHeight;
  document.body.append(made);
  return made;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('a box with no least height of its own', () => {
  it.each(['', 'auto', '0px'])(
    'takes the kit\x27s where it still scrolls (min-height "%s")',
    (own) => {
      const made = box(own);
      expect(floorIsOff(made)).toBe(true);
      keepFloor(made, () => true);
      expect(made.dataset['skFloor']).toBe('true');
      expect(floorIsOff(made)).toBe(false);
    },
  );

  it('does not take it where its content fits at that height', () => {
    const made = box();
    keepFloor(made, () => false);
    expect(made.dataset['skFloor']).toBeUndefined();
  });
});

describe('a box with a least height of its own', () => {
  it('keeps its own', () => {
    const made = box('120px');
    keepFloor(made, () => true);
    expect(made.dataset['skFloor']).toBeUndefined();
    expect(floorIsOff(made)).toBe(false);
  });

  it('that gets one later gives the kit\x27s up', () => {
    const made = box();
    keepFloor(made, () => true);
    made.style.minHeight = '120px';
    expect(floorIsOff(made)).toBe(true);
    keepFloor(made, () => true);
    expect(made.dataset['skFloor']).toBeUndefined();
  });
});
