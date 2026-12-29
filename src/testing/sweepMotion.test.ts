// @vitest-environment jsdom
/**
 * @file   src/testing/sweepMotion.test.ts
 * @brief  The sweep judges a screen only once nothing that ends is moving, late starts included.
 *
 * Responsibility: `motionEnded` waits for a running animation, also one that starts after its
 *                 first look, leaves one that repeats or is paused, and at the limit names what
 *                 still moves; the sweep reports that as a finding. The page's animations are
 *                 stated by the test.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { motionEnded, MOTION_QUIET_MS } from './sweepMotion.js';

// The page's `evaluate` runs the handed function here, on jsdom's document.
const page = {
  evaluate: (fn: (arg: unknown) => unknown, arg: unknown) => Promise.resolve(fn(arg)),
} as unknown as Page;

// An animation of a `<div class="card">` that runs while `running()` says so.
function animation(running: () => boolean, endTime = 200, paused = false): Animation {
  const target = document.createElement('div');
  target.className = 'card big';
  return {
    get playState() {
      if (paused) return 'paused';
      return running() ? 'running' : 'finished';
    },
    pending: false,
    // The document's timeline, which has no source: time moves it.
    timeline: { currentTime: 0 },
    effect: { target, getComputedTiming: () => ({ endTime }) },
  } as unknown as Animation;
}
const states = (list: () => Animation[]): void => {
  Object.assign(document, { getAnimations: list });
};

afterEach(() => {
  Reflect.deleteProperty(document, 'getAnimations');
  vi.restoreAllMocks();
});

describe('motionEnded', () => {
  it("does not wait for an animation that a scroll drives (the list's foot shadow, v0.67.4)", async () => {
    const driven = animation(() => true);
    Object.assign(driven, { timeline: { source: document.body } });
    states(() => [driven]);
    await expect(motionEnded(page, [], { limit: 200, quiet: 0 })).resolves.toBeNull();
    // The document's timeline has no source: an animation on it is time's.
    states(() => [animation(() => true)]);
    await expect(motionEnded(page, [], { limit: 200, quiet: 0 })).resolves.toContain('div.card');
  });

  it('does not wait for an animation with no timeline: the foot shadow of a box with no child to time it by', async () => {
    const lost = animation(() => true);
    Object.assign(lost, { timeline: null });
    states(() => [lost]);
    await expect(motionEnded(page, [], { limit: 200, quiet: 0 })).resolves.toBeNull();
  });

  it('waits for an animation that starts after the first look', async () => {
    const start = Date.now();
    const age = (): number => Date.now() - start;
    let ended = false;
    states(() => {
      if (age() < 100) return [];
      ended = age() >= 300;
      return [animation(() => age() < 300)];
    });
    await expect(motionEnded(page)).resolves.toBeNull();
    expect(ended).toBe(true);
    expect(age()).toBeGreaterThanOrEqual(300);
  });

  it('leaves one that repeats for ever, and one that is paused', async () => {
    states(() => [animation(() => true, Infinity), animation(() => true, 200, true)]);
    await expect(motionEnded(page)).resolves.toBeNull();
  });

  it('gives up at the limit and says what still moves', async () => {
    let clock = 0;
    // The test side's clock: the limit is measured there.
    vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    const bare = {
      playState: 'running',
      pending: false,
      timeline: { currentTime: 0 },
      effect: null,
    } as unknown as Animation;
    states(() => [animation(() => true), bare]);
    await expect(motionEnded(page)).resolves.toBe('div.card, an animation');
  });

  it('says nothing where a page cannot list its animations', async () => {
    await expect(motionEnded(page)).resolves.toBeNull();
  });
});

describe('declared motion', () => {
  const countdown = { selector: '.card', decision: 'O161' };

  it('is excused for its part and what that holds, and nothing else is', async () => {
    const inside = document.createElement('i');
    const part = animation(() => true);
    const target = (part.effect as unknown as { target: Element }).target;
    target.append(inside);
    const child = {
      playState: 'running',
      pending: false,
      timeline: { currentTime: 0 },
      effect: { target: inside, getComputedTiming: () => ({ endTime: 200 }) },
    } as unknown as Animation;
    states(() => [part, child]);
    await expect(motionEnded(page, [countdown])).resolves.toBeNull();
    let clock = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    const other = animation(() => true);
    (other.effect as unknown as { target: Element }).target.className = 'toast';
    states(() => [part, other]);
    await expect(motionEnded(page, [countdown])).resolves.toBe('div.toast');
  });

  it('is refused without a decision number', async () => {
    const bare = { selector: '.card', decision: 'it ticks' };
    await expect(motionEnded(page, [bare])).rejects.toThrow(
      'the intended motion of ".card" names no decision number',
    );
  });
});

describe('motionEnded and the fit (K281)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('waits while an element carries the mark of a fit on its way, with no quiet moment asked', async () => {
    document.body.innerHTML = '<main data-sk-fit-pending></main>';
    states(() => []);
    const marked = document.querySelector('main') as HTMLElement;
    setTimeout(() => {
      marked.removeAttribute('data-sk-fit-pending');
    }, 150);
    const start = Date.now();
    await expect(motionEnded(page, [], { limit: 5000, quiet: 0 })).resolves.toBeNull();
    expect(Date.now() - start).toBeGreaterThanOrEqual(140);
  });

  it('names the fit where it is still on its way at the limit', async () => {
    document.body.innerHTML = '<main data-sk-fit-pending></main>';
    states(() => []);
    let clock = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    const said = await motionEnded(page);
    expect(said).toContain('the fit');
    // It names the held clock as a possible cause, and the option that answers it (K288).
    expect(said).toContain('heldClock: true');
  });
});

describe('motionEnded and a clock the caller holds (K288)', () => {
  it('advances a held clock one frame at a time while the fit is on its way, when the caller says it holds it', async () => {
    document.body.innerHTML = '<main data-sk-fit-pending></main>';
    states(() => []);
    const frames: number[] = [];
    // The fit runs in a frame: the page's clock moving is what clears its mark.
    const holder = {
      ...page,
      clock: {
        runFor: (ms: number) => {
          frames.push(ms);
          if (frames.length === 3)
            document.querySelector('main')?.removeAttribute('data-sk-fit-pending');
          return Promise.resolve();
        },
      },
    } as unknown as Page;
    await expect(
      motionEnded(holder, [], { limit: 5000, quiet: 0, heldClock: true }),
    ).resolves.toBeNull();
    expect(frames).toEqual([16, 16, 16]);
  });

  it('leaves a held clock alone without the option, and where no fit is on its way', async () => {
    const frames: number[] = [];
    const holder = {
      ...page,
      clock: {
        runFor: (ms: number) => {
          frames.push(ms);
          return Promise.resolve();
        },
      },
    } as unknown as Page;
    states(() => []);
    document.body.innerHTML = '<main data-sk-fit-pending></main>';
    setTimeout(() => {
      document.querySelector('main')?.removeAttribute('data-sk-fit-pending');
    }, 120);
    await motionEnded(holder, [], { limit: 5000, quiet: 0 });
    document.body.innerHTML = '<main></main>';
    await motionEnded(holder, [], { limit: 5000, quiet: 0, heldClock: true });
    expect(frames).toEqual([]);
  });

  it('says so at the limit when the held clock was advanced and the fit still did not end', async () => {
    document.body.innerHTML = '<main data-sk-fit-pending></main>';
    states(() => []);
    let clock = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1000));
    const holder = { ...page, clock: { runFor: () => Promise.resolve() } } as unknown as Page;
    await expect(
      motionEnded(holder, [], { limit: 5000, quiet: 0, heldClock: true }),
    ).resolves.toContain('advanced frame by frame');
  });
});

describe('motionEnded and the next rendering (K281)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('looks only after the next rendering, where the fit has heard of a resize and marked itself', async () => {
    document.body.innerHTML = '<main></main>';
    states(() => []);
    // The page's observers: the fit's (made first) marks the root when it is told, the look's own comes after it.
    const told: Array<() => void> = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly call: () => void) {}
        observe(): void {
          told.push(this.call);
        }
        disconnect(): void {}
      },
    );
    const asked = motionEnded(page, [], { limit: 5000, quiet: 0 });
    // A turn later the page has not rendered: nothing was looked at, so a screen being laid out is not "still" yet.
    await new Promise((done) => setTimeout(done, 20));
    expect(told).toHaveLength(1);
    // The rendering: the fit's observer marks the root first, then the look's own is delivered.
    document.querySelector('main')?.setAttribute('data-sk-fit-pending', '');
    setTimeout(() => {
      document.querySelector('main')?.removeAttribute('data-sk-fit-pending');
    }, 120);
    told[0]?.();
    const start = Date.now();
    await expect(asked).resolves.toBeNull();
    expect(Date.now() - start).toBeGreaterThanOrEqual(100);
  });
});

// A page whose clock is held, as after `page.clock.pauseAt`: while the page's code runs, its time
// stands still and its timers never fire.
const held = {
  evaluate: (fn: (arg: unknown) => unknown, arg: unknown) => {
    const { setTimeout: timer } = globalThis;
    const now = Date.now;
    const frozen = now();
    Date.now = () => frozen;
    globalThis.setTimeout = (() => 0) as unknown as typeof setTimeout;
    try {
      return Promise.resolve(fn(arg));
    } finally {
      Date.now = now;
      globalThis.setTimeout = timer;
    }
  },
} as unknown as Page;

describe('motionEnded on a held clock', () => {
  it('returns right after the quiet moment on a still page', async () => {
    states(() => []);
    const start = Date.now();
    await expect(motionEnded(held)).resolves.toBeNull();
    // Waiting on the page's own clock would never end: a hang here is the test's own timeout, and no
    // real-time bound is set that a busy machine could break.
    expect(Date.now() - start).toBeGreaterThanOrEqual(MOTION_QUIET_MS);
  });

  it('waits out an animation, which the browser moves on its own time', async () => {
    const start = performance.now();
    states(() => [animation(() => performance.now() - start < 200)]);
    await expect(motionEnded(held)).resolves.toBeNull();
    expect(performance.now() - start).toBeGreaterThanOrEqual(200);
  });
});
