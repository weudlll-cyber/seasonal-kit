// @vitest-environment jsdom
/**
 * @file   src/fitSettle.test.ts
 * @brief  One fitting of a screen: the scale, the floor, and who scrolls when it does not fit (prototype "simple fit").
 *
 * Responsibility: `settle` finds the largest scale in [floor, ceiling] at which a modelled content fits, the same
 *                 answer however it is reached; counts the lists at their least rows up to 1 and whole above 1; marks
 *                 `fit` where the lists can scroll inside, `scroll` where even the least rows are over; leaves a
 *                 screen with floor and ceiling 1 alone. The measurement is a
 *                 model (jsdom lays nothing out): used = fixed + parts * scale, a list as high as its rows or its least.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Fitting } from './fitMeasure.js';

// `cliff`: above this scale a part wraps and the content jumps by 1000 (a line of text breaking).
// `marked`: whether the root carried the fitting's mark at every reading (no transition runs then, K286).
const model = {
  fixed: 0,
  parts: 0,
  whole: 0,
  least: 0,
  room: 100,
  reads: 0,
  cliff: Infinity,
  marked: true,
};

vi.mock('./fitMeasure.js', async (original) => ({
  ...(await original<typeof import('./fitMeasure.js')>()),
  measure: (root: HTMLElement): Fitting => {
    model.reads += 1;
    model.marked = model.marked && root.hasAttribute('data-sk-fitting');
    const scale = Number(root.dataset['skFitScale']);
    const list = root.dataset['skReading'] === 'whole' ? model.whole : model.least;
    const wrapped = scale > model.cliff ? 1000 : 0;
    return { used: model.fixed + (model.parts + list) * scale + wrapped, room: model.room };
  },
}));

// The scale on the root each time the lists' least heights were renewed (./leastRows): they stand at that scale.
const renewedAt: string[] = [];
vi.mock('./leastRows.js', () => ({
  renewLeast: (root: HTMLElement): void => {
    renewedAt.push(root.style.getPropertyValue('--fit'));
  },
}));

const { settle, unchanged } = await import('./fitSettle.js');

afterEach(() => {
  document.body.innerHTML = '';
});

function screen(): { root: HTMLElement; box: HTMLElement } {
  document.body.innerHTML = '<div id="box"><div id="root"></div></div>';
  return {
    root: document.getElementById('root') as HTMLElement,
    box: document.getElementById('box') as HTMLElement,
  };
}

// The model's content; it starts the count of reads again and has no fixed part (`model.fixed` is
// what does not follow the scale).
const content = (parts: number, whole = 0, least = 0, room = 100): void =>
  void Object.assign(model, { fixed: 0, parts, whole, least, room, reads: 0, marked: true });

describe('settle', () => {
  it('stays at 1 where the content fits and the ceiling is 1', () => {
    const { root, box } = screen();
    content(80);
    expect(settle(root, box, 0.6, 1)).toBe(1);
    expect(root.style.getPropertyValue('--fit')).toBe('1');
    expect(root.dataset['skFit']).toBe('fit');
  });

  it('grows up to the ceiling where there is room, and no further', () => {
    const { root, box } = screen();
    content(50);
    expect(settle(root, box, 0.6, 1.5)).toBe(1.5);
    content(80);
    const grown = settle(root, box, 0.6, 1.5);
    expect(grown).toBeGreaterThan(1.2);
    expect(grown).toBeLessThan(1.3);
  });

  it('shrinks to the largest scale that fits, between the floor and 1', () => {
    const { root, box } = screen();
    content(125);
    const shrunk = settle(root, box, 0.6, 1);
    // 125 * 0.8 = 100 fills the room exactly: that scale fits.
    expect(shrunk).toBeGreaterThan(0.77);
    expect(shrunk).toBeLessThanOrEqual(0.8);
    expect(root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });

  it('refines the guess where the parts do not shrink in proportion', () => {
    const { root, box } = screen();
    // The model shrinks with scale, but a fixed part makes the guess (of 1) too low.
    content(100);
    model.fixed = 60;
    const scale = settle(root, box, 0.2, 1);
    expect(scale).toBeGreaterThan(0.25);
    expect(scale).toBeLessThanOrEqual(0.4);
  });

  it('counts only the least rows of the lists, the rest scrolls inside their boxes', () => {
    const { root, box } = screen();
    content(40, 400, 30);
    expect(settle(root, box, 0.6, 1)).toBe(1);
    expect(root.dataset['skFit']).toBe('fit');
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
  });

  it('grows only while every row of the lists is shown', () => {
    const { root, box } = screen();
    content(40, 400, 30);
    expect(settle(root, box, 0.6, 1.5)).toBe(1);
    content(40, 20, 30);
    expect(settle(root, box, 0.6, 1.5)).toBeGreaterThan(1.5 - 0.01);
  });
});

describe('settle, the lists at the scale it settled at (K293, KF-19, KF-22)', () => {
  // The search reads the step above the fit last where that is over, so the scale of its last reading is not the answer;
  // the lists' least heights (a part's `min-height`) must stand at the answer, or their watchers write it a frame later:
  // a new size for a root that is its own box, and for a fitted root in a grid with another, which fits again without end.
  it('renews the least heights at the scale it settled at, after the last reading at another', () => {
    const { root, box } = screen();
    content(125);
    renewedAt.length = 0;
    const scale = settle(root, box, 0.6, 1);
    expect(scale).toBeLessThan(1);
    expect(renewedAt.at(-1), 'the last renewal is at the settled scale').toBe(String(scale));
    expect(model.reads, 'and it is no reading').toBeGreaterThan(1);
  });

  it('renews nothing more where the last reading was at the settled scale', () => {
    const { root, box } = screen();
    content(50);
    renewedAt.length = 0;
    // The first reading fits at the ceiling: the search ends there.
    expect(settle(root, box, 0.6, 1.5)).toBe(1.5);
    expect(renewedAt).toEqual([]);
  });

  it('measures nothing and renews nothing for a screen that never changes', () => {
    const { root, box } = screen();
    content(80);
    renewedAt.length = 0;
    expect(settle(root, box, 1, 1)).toBe(1);
    expect(renewedAt).toEqual([]);
    expect(model.reads).toBe(0);
  });
});

describe('settle, at the floor', () => {
  it('takes the floor where nothing larger fits, and lets the lists scroll inside', () => {
    const { root, box } = screen();
    content(160, 400, 6);
    expect(settle(root, box, 0.6, 1)).toBe(0.6);
    expect(root.hasAttribute('data-sk-fit-floor')).toBe(true);
    expect(root.dataset['skFit']).toBe('fit');
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
    expect(root.hasAttribute('data-sk-reading')).toBe(false);
  });
});

describe('settle, how many readings', () => {
  it('settles a screen that has not changed with two readings and one more at the end', () => {
    const { root, box } = screen();
    content(125);
    const first = settle(root, box, 0.6, 1.5);
    model.reads = 0;
    expect(settle(root, box, 0.6, 1.5)).toBe(first);
    // The last scale, the next step up, and the one reading of the end (the lists at the floor).
    expect(model.reads).toBeLessThanOrEqual(4);
  });

  it('takes two readings for a screen that was settled and has not changed: its scale and the step above', () => {
    const { root, box } = screen();
    content(80);
    const first = settle(root, box, 0.6, 1.5);
    expect(first).toBeGreaterThan(1.2);
    model.reads = 0;
    expect(settle(root, box, 0.6, 1.5)).toBe(first);
    expect(model.reads).toBe(2);
  });

  it('finds a screen whose parts follow the scale in a line in a few readings, from any start', () => {
    const { root, box } = screen();
    content(120);
    model.fixed = 30;
    const scale = settle(root, box, 0.2, 1);
    expect(model.reads).toBeLessThanOrEqual(6);
    expect(scale).toBeGreaterThan(0.55);
    expect(scale).toBeLessThanOrEqual(0.58);
  });
});

describe('settle, a content that does not follow the scale', () => {
  it('reaches the ceiling in a few readings where the content sits at its limit at every scale', () => {
    const { root, box } = screen();
    // Used 100 of 100 at every scale (a width that is the box's width): the aim stays where it is.
    content(0);
    model.fixed = 100;
    expect(settle(root, box, 0.6, 1.5)).toBe(1.5);
    expect(model.reads).toBeLessThanOrEqual(12);
  });
});

describe('settle, a content that jumps', () => {
  it('ends at the last scale before the jump in a few readings, where the aim cannot find it', () => {
    const { root, box } = screen();
    content(50);
    model.cliff = 0.73;
    model.reads = 0;
    const scale = settle(root, box, 0.2, 1);
    model.cliff = Infinity;
    expect(scale).toBeLessThanOrEqual(0.73);
    expect(model.reads).toBeLessThanOrEqual(16);
    expect(scale).toBeGreaterThan(0.7);
  });
});

describe('settle, who scrolls', () => {
  it('scrolls the screen as a whole only where even the least rows are over', () => {
    const { root, box } = screen();
    content(200, 400, 30);
    expect(settle(root, box, 0.6, 1)).toBe(0.6);
    expect(root.dataset['skFit']).toBe('scroll');
    expect(root.hasAttribute('data-sk-reading')).toBe(false);
    expect(box.dataset['skFit']).toBe('scroll');
    // The scroller of a whole screen is no list: its own mark, not the list's class.
    expect(box.classList.contains('sk-scroll-box')).toBe(false);
    // A new fitting that fits takes every mark off again.
    content(40);
    settle(root, box, 0.6, 1);
    expect(box.dataset['skFit']).toBeUndefined();
  });
});

describe('settle, transitions', () => {
  it('reads every scale with the root marked as fitting, and takes the mark off after the last', () => {
    const { root, box } = screen();
    content(300, 0, 0);
    settle(root, box, 0.6, 1.5);
    expect(model.reads).toBeGreaterThan(1);
    expect(model.marked).toBe(true);
    expect(root.hasAttribute('data-sk-fitting')).toBe(false);
  });
});

describe('settle, what stays the same', () => {
  it('is the same answer however the content got here', () => {
    const { root, box } = screen();
    content(300, 0, 0);
    const first = settle(root, box, 0.6, 1.5);
    content(10);
    settle(root, box, 0.6, 1.5);
    content(300, 0, 0);
    expect(settle(root, box, 0.6, 1.5)).toBe(first);
  });

  it('measures nothing for a screen that never changes', () => {
    const { root, box } = screen();
    content(500);
    expect(settle(root, box, 1, 1)).toBe(1);
    expect(root.dataset['skFit']).toBe('fit');
    expect(model.reads).toBe(0);
  });

  it('takes the floor at once where the floor is 1 or the first guess is under it', () => {
    const { root, box } = screen();
    content(500);
    expect(settle(root, box, 1, 1.5)).toBe(1);
    expect(settle(root, box, 0.9, 1)).toBe(0.9);
  });
});

describe('unchanged (K320)', () => {
  it('says no for a screen that was never fitted', () => {
    const { root, box } = screen();
    content(125);
    expect(unchanged(root, box)).toBe(false);
  });

  it('says yes while one reading at the settled scale is the one the fitting made there, and no when it is not', () => {
    const { root, box } = screen();
    content(125);
    settle(root, box, 0.6, 1);
    model.reads = 0;
    expect(unchanged(root, box)).toBe(true);
    // One reading, not a search.
    expect(model.reads).toBe(1);
    // The content grew by what no part's size would say.
    model.parts = 130;
    expect(unchanged(root, box)).toBe(false);
    // Room too.
    model.parts = 125;
    model.room = 90;
    expect(unchanged(root, box)).toBe(false);
  });
});

describe('unchanged, what it reads and leaves', () => {
  it('reads as a fitting reads: the transitions off, the marks off, the lists as the mode of the scale says', () => {
    const { root, box } = screen();
    content(125, 400, 30);
    const scale = settle(root, box, 0.6, 1);
    expect(scale).toBeLessThan(1);
    const seen: string[] = [];
    model.reads = 0;
    const mark = root.dataset['skFit'];
    const original = model.parts;
    Object.defineProperty(model, 'parts', {
      configurable: true,
      get: () => {
        seen.push(
          [
            root.hasAttribute('data-sk-fitting'),
            root.hasAttribute('data-sk-fit'),
            root.dataset['skReading'],
          ].join(),
        );
        return original;
      },
    });
    expect(unchanged(root, box)).toBe(true);
    Object.defineProperty(model, 'parts', { configurable: true, writable: true, value: original });
    expect(seen).toEqual(['true,false,least']);
    // Everything of the last fitting is back, and the lists are no longer being read.
    expect(root.dataset['skFit']).toBe(mark);
    expect(root.hasAttribute('data-sk-reading')).toBe(false);
    expect(root.hasAttribute('data-sk-fitting')).toBe(false);
    expect(root.style.getPropertyValue('--fit')).toBe(String(scale));
  });

  it('says yes for a screen with nothing to fit (a floor and a ceiling of 1): no change can be news', () => {
    const { root, box } = screen();
    content(500);
    settle(root, box, 1, 1);
    model.reads = 0;
    expect(unchanged(root, box)).toBe(true);
    expect(model.reads).toBe(0);
  });
});
