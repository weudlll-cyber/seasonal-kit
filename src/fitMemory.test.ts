// @vitest-environment jsdom
/**
 * @file   src/fitMemory.test.ts
 * @brief  A screen fitted again is measured, not restyled: the last scale is where it starts.
 *
 * Responsibility: v0.64.0's refit rules (K180): where nothing became smaller and the screen still
 *                 fits, a fitting writes neither `--fit` nor the page's value; where something shrank,
 *                 grew, or the ceiling was raised it finds the same scale a new screen would, in few
 *                 tries; the page's value is written only where it changes and is not taken off
 *                 between two fits; content that grows past a box of the same size fits again.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIT_FLOORS, settle, watchFit } from './fit.js';
import { keep, recall } from './fitMemory.js';

const { scale: FLOOR, ceiling: CEILING } = FIT_FLOORS['mini-games'];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
});

// A screen with one part of `natural` px at scale 1 that shrinks with it, in a box `room` px high.
function screenOf(natural: number, room: number, into?: HTMLElement) {
  const box = into ?? document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  part.textContent = 'content';
  root.append(part);
  box.append(root);
  const size = { natural, room, spill: 0 };
  if (into === undefined) {
    box.style.overflowY = 'auto';
    document.body.append(box);
    Object.defineProperty(box, 'clientHeight', { get: () => size.room });
  }
  Object.defineProperty(part, 'scrollHeight', { get: () => size.spill });
  const scaleNow = (): number => parseFloat(root.style.getPropertyValue('--fit')) || 1;
  Object.defineProperty(part, 'offsetHeight', { get: () => size.natural * scaleNow() });
  part.getBoundingClientRect = () => new DOMRect(0, 0, 100, size.natural * scaleNow());
  const writes = vi.spyOn(root.style, 'setProperty');
  // The scales `--fit` was set to since the last call.
  const tried = (): string[] => {
    const values = writes.mock.calls.filter(([name]) => name === '--fit').map(([, value]) => value);
    writes.mockClear();
    return values as string[];
  };
  return { box, root, part, size, tried };
}

// What a new screen of this natural height settles at.
const fresh = (natural: number, room: number): number => {
  const s = screenOf(natural, room);
  return settle(s.root, s.box, FLOOR, CEILING);
};

describe('a screen fitted again starts at the last scale (v0.64.0)', () => {
  it('writes the scale once, unchanged, where nothing on it changed', () => {
    const s = screenOf(500, 400);
    const scale = settle(s.root, s.box, FLOOR, CEILING);
    s.tried();
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(scale);
    // The one write is the result's own, the value the root already has: nothing is restyled.
    expect(s.tried()).toEqual([String(scale)]);
  });

  it.each([
    ['a part that grew', 540, 400],
    ['a part that grew a lot', 1_200, 400],
    ['a part that shrank', 470, 400],
    ['a part that shrank a lot', 100, 400],
    ['a lower box', 500, 330],
    ['a higher box', 500, 560],
  ])('finds what a new screen would, after %s', (_name, natural, room) => {
    const s = screenOf(500, 400);
    settle(s.root, s.box, FLOOR, CEILING);
    Object.assign(s.size, { natural, room });
    s.tried();
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(fresh(natural, room));
  });

  it('tries few scales where the parts shrink with the scale', () => {
    const s = screenOf(500, 400);
    settle(s.root, s.box, FLOOR, CEILING);
    s.size.natural = 540;
    s.tried();
    settle(s.root, s.box, FLOOR, CEILING);
    // The remembered scale (it no longer holds), then a load's search: the scale 1, one guess and the
    // result, at most (v0.66.7; up to v0.66.6 the search began at the last scale: three).
    expect(s.tried().length).toBeLessThanOrEqual(4);
  });

  it('searches again where the last fitting stopped at a lower ceiling', () => {
    const s = screenOf(200, 400);
    expect(settle(s.root, s.box, FLOOR)).toBe(1);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(CEILING);
  });

  it('forgets a screen that scrolled', () => {
    const s = screenOf(2_000, 400);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    s.size.natural = 500;
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(fresh(500, 400));
  });
});

describe('the deciding side changed between two fittings (v0.65.0)', () => {
  // The width decides at first (a margin beside the part), the height once the margin goes: the two
  // heights and widths are not comparable, and a larger scale fits.
  it('searches again, so the screen does not stay smaller than it needs', () => {
    const s = screenOf(2_300, 2_000);
    Object.defineProperty(s.box, 'clientWidth', { get: () => 1_000 });
    const margin = { px: 300 };
    s.part.getBoundingClientRect = () => {
      const scale = parseFloat(s.root.style.getPropertyValue('--fit')) || 1;
      return new DOMRect(0, 0, 900 * scale + margin.px, 2_300 * scale);
    };
    const narrow = settle(s.root, s.box, FLOOR, CEILING);
    margin.px = 0;
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBeGreaterThan(narrow);
  });
});

describe('a result at the floor is never remembered (v0.64.5)', () => {
  // Bingo's spectator on load: a first screen in the box leaves; the next one is, for a moment, high at
  // every scale, and a game's rule on the floor's mark makes it fit there. It is as wide as its box, so
  // the width is the tighter side once the moment has passed, and nothing reads as smaller.
  const loading = (box: HTMLElement) => {
    const s = screenOf(200, 367, box);
    const moment = { on: true };
    s.part.getBoundingClientRect = () => {
      const scale = parseFloat(s.root.style.getPropertyValue('--fit')) || 1;
      const tall = s.root.hasAttribute('data-sk-fit-floor') ? 300 : 505;
      return new DOMRect(0, 0, 1199, moment.on ? tall : 200 * scale);
    };
    return { ...s, moment };
  };

  it('searches anew at the next fitting, so the screen is as large as it has room for', () => {
    const first = screenOf(500, 367);
    Object.defineProperty(first.box, 'clientWidth', { get: () => 1200 });
    settle(first.root, first.box, FLOOR, CEILING);
    first.root.remove();
    const s = loading(first.box);
    expect(settle(s.root, first.box, FLOOR, CEILING)).toBe(FLOOR);
    expect(s.root.dataset['skFit']).toBe('fit');
    expect(recall(s.root, first.box)).toBeNull();
    s.moment.on = false;
    expect(settle(s.root, first.box, FLOOR, CEILING)).toBe(CEILING);
  });
});

describe('a new screen does not depend on what its box held before (v0.64.1)', () => {
  it.each([[100], [300], [500], [800], [2_000]])(
    'finds what a new screen in an empty box would, after a screen of %i px',
    (before) => {
      const first = screenOf(before, 400);
      settle(first.root, first.box, FLOOR, CEILING);
      const second = screenOf(500, 400, first.box);
      expect(settle(second.root, first.box, FLOOR, CEILING)).toBe(fresh(500, 400));
    },
  );
});

describe('what a fitting leaves to the next one (v0.64.0)', () => {
  const kept = () => {
    const s = screenOf(500, 400);
    s.root.style.setProperty('--fit', '1');
    keep(s.root, s.box, { scale: 1, used: 300, wide: false, ceiling: CEILING });
    return s;
  };

  it('is nothing for another box, or where something else wrote the scale', () => {
    const s = kept();
    expect(recall(s.root, s.box)?.scale).toBe(1);
    expect(recall(s.root, document.createElement('div'))).toBeNull();
    s.root.style.setProperty('--fit', '0.9');
    expect(recall(s.root, s.box)).toBeNull();
  });

  it('does not hold once an element is gone, and takes no note of one in a scrolling box', () => {
    const s = screenOf(500, 400);
    const list = document.createElement('div');
    list.style.overflowY = 'auto';
    const extra = document.createElement('p');
    s.root.append(list, extra);
    s.root.style.setProperty('--fit', '1');
    keep(s.root, s.box, { scale: 1, used: 300, wide: false, ceiling: CEILING });
    list.append(document.createElement('p'));
    expect(recall(s.root, s.box)?.holds({ used: 300, room: 400 }, CEILING)).toBe(true);
    extra.remove();
    expect(recall(s.root, s.box)?.holds({ used: 300, room: 400 }, CEILING)).toBe(false);
  });
});

describe("the page's value is written only where it changes (v0.64.0)", () => {
  it('is 1 below scale 1, and stays on <html> between two fits of one screen', async () => {
    const s = screenOf(500, 400);
    s.box.getBoundingClientRect = () => new DOMRect(0, 0, window.innerWidth, window.innerHeight);
    Object.defineProperty(s.box, 'clientWidth', { get: () => window.innerWidth });
    const heard: MutationRecord[] = [];
    const writes = new MutationObserver((records) => heard.push(...records));
    writes.observe(document.documentElement, { attributeFilter: ['data-sk-fit-page'] });
    const first = watchFit(s.root, 'mini-games');
    first();
    const second = watchFit(s.root, 'mini-games');
    await Promise.resolve();
    expect([...heard, ...writes.takeRecords()]).toHaveLength(1);
    expect(document.documentElement.dataset['skFitPage']).toBe('1');
    writes.disconnect();
    second();
  });
});

describe('content that grows in a box of the same size fits again (v0.64.0, Bingo D)', () => {
  it('takes a grown overflow as a change, and the same overflow only once', async () => {
    const s = screenOf(300, 400);
    const stop = watchFit(s.root, 'mini-games');
    const delivered = (): Promise<unknown> => new Promise((r) => setTimeout(r, 0));
    const change = async (text: string): Promise<string[]> => {
      s.part.textContent = text;
      await delivered();
      return s.tried();
    };
    await delivered();
    s.tried();
    expect(await change('content!')).toEqual([]);
    s.size.spill = 40;
    expect((await change('a longer name')).length).toBeGreaterThan(0);
    expect(await change('another longer name')).toEqual([]);
    stop();
  });
});

describe('a stylesheet change or the sk-refit event fits again (v0.66.4)', () => {
  // The part grew with no size, word or notification of the kit's; only the rule that did it is told.
  const later = (): Promise<unknown> => new Promise((r) => setTimeout(r, 60));
  async function grown(tell: () => void): Promise<string[]> {
    const s = screenOf(300, 400);
    const stop = watchFit(s.root, 'mini-games');
    await later();
    s.tried();
    s.size.natural = 600;
    tell();
    await later();
    const tried = s.tried();
    stop();
    return tried;
  }

  it('fits again when a style element is added, rewritten or taken away, or a sheet is switched', async () => {
    const style = document.createElement('style');
    const adds = () => {
      document.head.append(style);
    };
    const rewrites = () => {
      style.append(document.createTextNode('p { margin: 0 }'));
    };
    const switches = () => {
      style.setAttribute('media', 'print');
    };
    const removes = () => {
      style.remove();
    };
    for (const change of [adds, rewrites, switches, removes]) {
      expect((await grown(change)).length).toBeGreaterThan(0);
    }
  });

  it('fits again on the sk-refit event, for a rule changed through the CSS object model', async () => {
    expect(
      (await grown(() => document.dispatchEvent(new Event('sk-refit')))).length,
    ).toBeGreaterThan(0);
  });

  it('does nothing for a change nothing tells it of, and listens no more once stopped', async () => {
    expect(await grown(() => undefined)).toEqual([]);
    const s = screenOf(300, 400);
    watchFit(s.root, 'mini-games')();
    await later();
    s.tried();
    s.size.natural = 600;
    document.dispatchEvent(new Event('sk-refit'));
    document.head.append(document.createElement('style'));
    await later();
    expect(s.tried()).toEqual([]);
  });
});
