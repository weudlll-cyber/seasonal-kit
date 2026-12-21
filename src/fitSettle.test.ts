// @vitest-environment jsdom
/**
 * @file   src/fitSettle.test.ts
 * @brief  What a fitting finds, as properties: the largest scale of a fixed grid, never smaller in a
 *         larger box; a layout that fills its box fits; a box that answers the scale settles.
 *
 * Responsibility: v0.60.2's three fit corrections (K168, Bingo's adoption of v0.60.1, §27):
 *                 - `settle`'s result is the largest hundredth at which the parts fit, so over
 *                   seeded boxes from small to large, with a part that shrinks and one that does not,
 *                   with and without the ceiling, the scale never falls as the box grows and no larger
 *                   grid scale fits;
 *                 - a part that is only stretched to the box's bottom edge is measured at its natural
 *                   height (and its style is put back), a part past the edge or too high at its natural
 *                   height is still over;
 *                 - `watchFit` on a box whose size changes after every fitting fits at most three more
 *                   times in a row, and again at once for a reason from outside (the root font, a later
 *                   notification).
 *                 The fixed screens of ./fit.test.ts, ./fitEdges.test.ts, ./fitGuarantee.test.ts carry the rest.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIT_FLOORS, settle, watchFit } from './fit.js';

const { scale: FLOOR, ceiling: CEILING } = FIT_FLOORS['mini-games'];

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

// A small seeded generator (mulberry32), so a failing box is the same every run.
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A screen whose one fixed part is `fixed` px that never shrink plus `natural` px at scale 1 that
// shrink with it, in a box `room` px high. `stretch`: the part is as high as the box unless its
// height is turned off (a grid or flex that fills).
function screenOf(natural: number, fixed: number, room: number, stretch = false) {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  part.textContent = 'content';
  root.append(part);
  box.append(root);
  document.body.append(box);
  let height = room;
  Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => height });
  part.getBoundingClientRect = () => {
    const scale = parseFloat(root.style.getPropertyValue('--fit')) || 1;
    const own = fixed + natural * scale;
    const stretched = stretch && part.style.getPropertyValue('height') !== 'auto';
    return new DOMRect(0, 0, 100, stretched ? Math.max(own, height) : own);
  };
  return {
    box,
    root,
    part,
    resize: (h: number) => {
      height = h;
    },
  };
}

describe('the settled scale is the largest of the grid and never falls as the box grows', () => {
  const CASES: Array<[string, number, number, number]> = [
    ['a part that shrinks', 500, 0, CEILING],
    ['a part that shrinks, no growth', 500, 0, 1],
    ['a part that does not shrink', 300, 120, CEILING],
    ['a part that is mostly fixed', 100, 400, CEILING],
  ];
  it.each(CASES)('%s', { timeout: 30_000 }, (_name, natural, fixed, ceiling) => {
    const next = seeded(601);
    const rooms = Array.from({ length: 40 }, () => 150 + Math.floor(next() * 1_350)).sort(
      (a, b) => a - b,
    );
    let before = 0;
    for (const room of rooms) {
      const s = screenOf(natural, fixed, room);
      const scale = settle(s.root, s.box, FLOOR, ceiling);
      expect(scale).toBeGreaterThanOrEqual(before);
      before = scale;
      // It fits (a pixel kept back) unless it is at its floor, and the next hundredth does not.
      const used = (at: number): number => fixed + natural * at;
      if (scale > FLOOR) expect(used(scale)).toBeLessThanOrEqual(room - 1);
      const larger = Math.round((scale + 0.01) * 1000) / 1000;
      if (scale < ceiling && scale >= FLOOR) expect(used(larger)).toBeGreaterThan(room - 1);
    }
  });
});

describe('the largest scale of the grid is found whatever the parts do with the scale (v0.64.1)', () => {
  // The parts take `500 * scale ** power` px: the search interpolates between what it has measured, and
  // a power far from 1 is where that guesses worst. It must still end on the largest scale that fits.
  it.each([0.3, 1, 2.5, 6])('parts that grow as the scale to the power %s', (power) => {
    const next = seeded(77);
    for (let i = 0; i < 25; i += 1) {
      const room = 120 + Math.floor(next() * 1_100);
      const s = screenOf(500, 0, room);
      const taken = (scale: number): number => 500 * scale ** power;
      s.part.getBoundingClientRect = () =>
        new DOMRect(0, 0, 100, taken(parseFloat(s.root.style.getPropertyValue('--fit')) || 1));
      const scale = settle(s.root, s.box, FLOOR, CEILING);
      const fitting: number[] = [];
      for (let k = 0; k <= 90; k += 1) {
        const at = Math.round((FLOOR + k * 0.01) * 1000) / 1000;
        if (taken(at) <= room - 1) fitting.push(at);
      }
      expect(scale).toBe(fitting.at(-1) ?? FLOOR);
    }
  });
});

describe('a layout that fills its box fits when its content does (v0.60.2)', () => {
  it('is measured at its natural height, so it fits and grows where it has room', () => {
    const s = screenOf(300, 0, 400, true);
    expect(settle(s.root, s.box, FLOOR)).toBe(1);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBeGreaterThan(1);
    expect(s.root.dataset['skFit']).toBe('fit');
  });

  it('shrinks to the largest scale its content fits at, as a layout that does not fill does', () => {
    const filling = screenOf(500, 0, 400, true);
    const plain = screenOf(500, 0, 400);
    expect(settle(filling.root, filling.box, FLOOR)).toBe(settle(plain.root, plain.box, FLOOR));
    expect(settle(filling.root, filling.box, FLOOR)).toBe(0.79);
  });

  it('still scrolls at the floor where even the natural height is over', () => {
    const s = screenOf(2_000, 0, 400, true);
    expect(settle(s.root, s.box, FLOOR)).toBe(FLOOR);
    expect(s.root.dataset['skFit']).toBe('scroll');
  });

  it('is never "fit" in a box with no height around content: the floor, and it scrolls (v0.60.3)', () => {
    const s = screenOf(0, 0, 0);
    Object.defineProperty(s.root, 'scrollHeight', { get: () => 463 });
    Object.defineProperty(s.root, 'clientHeight', { get: () => 0 });
    s.root.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
    expect(settle(s.root, s.root, FLOOR, CEILING)).toBe(FLOOR);
    expect(s.root.dataset['skFit']).toBe('scroll');
  });

  it('puts the style it turned off back, an inline one included', () => {
    const s = screenOf(300, 0, 400, true);
    s.part.style.height = '50%';
    s.part.style.setProperty('flex', '1 1 0%', 'important');
    settle(s.root, s.box, FLOOR);
    expect(s.part.style.height).toBe('50%');
    expect(s.part.style.getPropertyValue('flex')).toBe('1 1 0%');
    expect(s.part.style.getPropertyPriority('flex')).toBe('important');
    expect(s.part.style.getPropertyValue('align-self')).toBe('');
    expect(s.part.style.getPropertyValue('min-height')).toBe('');
  });

  it('leaves a part past the edge as it is: over', () => {
    const s = screenOf(300, 0, 400);
    s.part.getBoundingClientRect = () => new DOMRect(0, 0, 100, 401);
    expect(settle(s.root, s.box, FLOOR)).toBeLessThan(1);
  });
});

describe('the parts that end at the box edge are read in one layout (v0.64.1)', () => {
  it('turns the stretch of every such part off before reading any of them', () => {
    const s = screenOf(300, 0, 400, true);
    const second = document.createElement('div');
    second.dataset['skFitFixed'] = '';
    second.textContent = 'more';
    s.root.append(second);
    const stretched = (el: HTMLElement): number =>
      el.style.getPropertyValue('height') === 'auto' ? 300 : 400;
    second.getBoundingClientRect = () => new DOMRect(0, 0, 100, stretched(second));
    // What the second part's style is when the first one is read (by its natural height, `auto`).
    const seen: string[] = [];
    const read = s.part.getBoundingClientRect.bind(s.part);
    s.part.getBoundingClientRect = () => {
      if (s.part.style.getPropertyValue('height') === 'auto') {
        seen.push(second.style.getPropertyValue('height'));
      }
      return read();
    };
    settle(s.root, s.box, FLOOR);
    expect(seen).toContain('auto');
    expect(second.style.getPropertyValue('height')).toBe('');
  });
});

describe('a screen fitted down to its floor says so (v0.64.2)', () => {
  it('marks the root `data-sk-fit-floor` while the scale is the floor, and takes it off when it is not', () => {
    const s = screenOf(500, 0, 100);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(true);
    s.resize(900);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBeGreaterThan(FLOOR);
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });

  // A game's rule on the mark: the part is this high while the mark stands.
  const ruled = (s: ReturnType<typeof screenOf>, marked: number): void => {
    s.part.getBoundingClientRect = () => {
      const scale = parseFloat(s.root.style.getPropertyValue('--fit')) || 1;
      const own = s.root.hasAttribute('data-sk-fit-floor') ? marked : 500 * scale;
      return new DOMRect(0, 0, 100, own);
    };
  };

  it('tries every scale without the last fitting’s mark (v0.64.4)', () => {
    const s = screenOf(500, 0, 100);
    ruled(s, 2_000);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    s.resize(400);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(0.79);
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });

  it('says of the floor what the screen is like with the mark’s rule (v0.64.4)', () => {
    const fits = screenOf(500, 0, 100);
    ruled(fits, 90);
    settle(fits.root, fits.box, FLOOR, CEILING);
    expect(fits.root.dataset['skFit']).toBe('fit');
    const over = screenOf(500, 0, 100);
    ruled(over, 300);
    settle(over.root, over.box, FLOOR, CEILING);
    expect(over.root.dataset['skFit']).toBe('scroll');
  });

  it('takes the mark off when the fit stops', () => {
    const s = screenOf(500, 0, 100);
    s.box.style.overflowY = 'auto';
    const stop = watchFit(s.root, 'mini-games');
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(true);
    stop();
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });

  it('does not mark a screen that never changes size (a floor and a ceiling of 1)', () => {
    const s = screenOf(500, 0, 100);
    settle(s.root, s.box, 1, 1);
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(false);
  });
});

describe('a screen that ended at its floor is tried there first (v0.66.1)', () => {
  // How many scales one fitting reads the part at.
  const read = (s: ReturnType<typeof screenOf>): Set<string> => {
    const seen = new Set<string>();
    const rect = s.part.getBoundingClientRect.bind(s.part);
    s.part.getBoundingClientRect = () => {
      seen.add(s.root.style.getPropertyValue('--fit'));
      return rect();
    };
    return seen;
  };

  it('reads one scale where it is still over at the floor', () => {
    const s = screenOf(500, 0, 100);
    settle(s.root, s.box, FLOOR, CEILING);
    const seen = read(s);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    expect([...seen]).toEqual([String(FLOOR)]);
    expect(s.root.dataset['skFit']).toBe('scroll');
  });

  // A box that padding does not make higher follows no content (v0.66.3 asks), so nothing fits.
  it('does so in a box that is as high as its part, and keeps the floor', () => {
    const s = screenOf(500, 0, 0);
    Object.defineProperty(s.box, 'clientHeight', {
      get: () => s.part.getBoundingClientRect().height,
    });
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    const seen = read(s);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    expect([...seen]).toEqual([String(FLOOR)]);
  });

  it('grows again where the screen fits at the floor by now, and forgets the floor', () => {
    const s = screenOf(500, 0, 100);
    settle(s.root, s.box, FLOOR, CEILING);
    s.resize(400);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(0.79);
    s.resize(100);
    const seen = read(s);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(FLOOR);
    expect(seen.size).toBeGreaterThan(1);
  });
});

describe('a look that began at the last scale ends where a fresh one would (v0.64.2)', () => {
  it('searches again as a new screen where the last scale led to a screen that does not fit', () => {
    const s = screenOf(500, 0, 330);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBeLessThan(0.7);
    // Small above 0.8, large below: a search down from the last scale finds nothing, one from 1 does.
    const taken = (at: number): number => (at < 0.8 ? 900 : 200 * at);
    s.part.getBoundingClientRect = () =>
      new DOMRect(0, 0, 100, taken(parseFloat(s.root.style.getPropertyValue('--fit')) || 1));
    const scale = settle(s.root, s.box, FLOOR, CEILING);
    expect(scale).toBeGreaterThanOrEqual(0.8);
    expect(s.root.dataset['skFit']).toBe('fit');
  });
});

describe('a look that finds the same scale changes nothing a watcher could see (v0.64.1)', () => {
  it('writes data-sk-fit-scale only when its value differs', async () => {
    const s = screenOf(500, 0, 400);
    const changes: string[] = [];
    new MutationObserver((list) => {
      changes.push(...list.map((m) => m.attributeName ?? ''));
    }).observe(s.root, { attributes: true, attributeFilter: ['data-sk-fit-scale'] });
    const first = settle(s.root, s.box, FLOOR, CEILING);
    await Promise.resolve();
    // The first fitting marks the root before it measures (v0.66.7), then writes its result.
    const count = changes.length;
    expect(count).toBeLessThanOrEqual(2);
    expect(settle(s.root, s.box, FLOOR, CEILING)).toBe(first);
    await Promise.resolve();
    expect(changes).toHaveLength(count);
  });
});

function watched() {
  let observed: (() => void) | null = null;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(cb: () => void) {
        observed = cb;
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const s = screenOf(300, 0, 400);
  s.box.style.overflowY = 'auto';
  const stop = watchFit(s.root, 'mini-games');
  return { s, stop, frames, fire: observed as unknown as () => void };
}

// The box takes a new size after each fitting, as a docked box does under bars that grow.
const answer = (w: ReturnType<typeof watched>, rounds: number): number => {
  let requested = 0;
  for (let i = 0; i < rounds; i += 1) {
    w.s.resize(401 + i);
    const before = w.frames.length;
    w.fire();
    if (w.frames.length > before) {
      requested += 1;
      w.frames.at(-1)?.(0);
    }
  }
  return requested;
};

describe('a box that answers the fit with a new size settles (v0.60.2)', () => {
  it('fits at most three more times in a row for sizes it gave the box itself', () => {
    const w = watched();
    expect(answer(w, 25)).toBe(3);
    w.stop();
  });

  it('fits again for a reason from outside, which starts the count again', () => {
    const w = watched();
    expect(answer(w, 10)).toBe(3);
    document.dispatchEvent(new CustomEvent('sk-root-font', { detail: { fontSize: 16 } }));
    expect(w.frames.length).toBeGreaterThan(3);
    w.frames.at(-1)?.(0);
    expect(answer(w, 10)).toBe(3);
    w.stop();
  });

  it('counts a size that comes long after a fitting as a new one', () => {
    const w = watched();
    expect(answer(w, 10)).toBe(3);
    vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5_000);
    expect(answer(w, 1)).toBe(1);
    w.stop();
  });

  it('ignores the size a fitting gave the box when the observer reports it', () => {
    const w = watched();
    w.s.resize(380);
    w.fire();
    w.frames.at(-1)?.(0);
    const frames = w.frames.length;
    w.fire();
    expect(w.frames).toHaveLength(frames);
    w.stop();
  });
});
