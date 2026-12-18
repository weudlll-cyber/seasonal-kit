// @vitest-environment jsdom
/**
 * @file   src/fitEdges.test.ts
 * @brief  The edges of the screen fit that mutation testing found unguarded, where jsdom's
 *         geometry can say (night audit 2026-11-25, piece 3).
 *
 * Responsibility: `nextScale` keeps the current scale when nothing is measured (0 used, 0 room);
 *                 a screen fits with a pixel to spare (v0.60.0); the fit follows the visual viewport (a phone's
 *                 keyboard) and lets go of it; a frame asked for twice is cancelled once, and the
 *                 last one again on stop; the scale is written as the number it is; text for
 *                 screen readers keeps a screen that fits at 1 (since v0.42.0). What needs
 *                 real boxes (scroll offsets, padding, the clipped-part counting) is measured in a
 *                 browser, in the showcase (showcase/layout.spec.ts), not here.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIT_FLOORS, nextScale, settle, watchFit } from './fit.js';
import { limitOf, measure } from './fitMeasure.js';

const MG = FIT_FLOORS['mini-games'].scale;
const CEILING = FIT_FLOORS['mini-games'].ceiling;

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('nextScale with nothing to measure', () => {
  it('keeps the scale when no height is used or no room is given', () => {
    expect(nextScale(0.8, 0, 400, MG)).toBe(0.8);
    expect(nextScale(0.8, -5, 400, MG)).toBe(0.8);
    expect(nextScale(0.8, 500, 0, MG)).toBe(0.8);
    expect(nextScale(0.8, 500, -1, MG)).toBe(0.8);
  });
});

// A screen whose one fixed part is `height` px high whatever the scale, in a box `room` high.
function screenOf(height: number, room: number) {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  root.append(part);
  box.append(root);
  document.body.append(box);
  Object.defineProperty(box, 'clientHeight', { get: () => room, configurable: true });
  part.getBoundingClientRect = () => new DOMRect(0, 0, 100, height);
  return { box, root };
}

describe('settle at the line between fitting and not', () => {
  it('fits with a pixel to spare, and never one pixel over (v0.60.0, K168)', () => {
    const fits = screenOf(399, 400);
    expect(settle(fits.root, fits.box, MG)).toBe(1);
    const tight = screenOf(399.5, 400);
    expect(settle(tight.root, tight.box, MG)).toBeLessThan(1);
    const over = screenOf(400.5, 400);
    expect(settle(over.root, over.box, MG)).toBeLessThan(1);
  });

  it('writes the scale as the number it is, on the root', () => {
    const s = screenOf(300, 400);
    settle(s.root, s.box, MG);
    expect(s.root.style.getPropertyValue('--fit')).toBe('1');
  });
});

describe('the watch follows the visual viewport and the frames it asks for', () => {
  it('listens to the visual viewport, and lets go of it on stop', () => {
    const viewport = new EventTarget();
    const add = vi.spyOn(viewport, 'addEventListener');
    const remove = vi.spyOn(viewport, 'removeEventListener');
    vi.stubGlobal('visualViewport', viewport);
    const s = screenOf(300, 400);
    const stop = watchFit(s.root, 'mini-games', false);
    expect(add).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(remove).not.toHaveBeenCalled();
    stop();
    expect(remove).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('cancels a frame it asked for before asking again, and on stop', () => {
    const viewport = new EventTarget();
    vi.stubGlobal('visualViewport', viewport);
    const cancel = vi.spyOn(globalThis, 'cancelAnimationFrame');
    // A box whose height the test changes, so each viewport event is a real resize.
    let room = 400;
    const s = screenOf(300, 400);
    Object.defineProperty(s.root, 'clientHeight', { get: () => room, configurable: true });
    // `self`: the root's own box is the one that is watched.
    const stop = watchFit(s.root, 'mini-games', true);
    room = 410;
    viewport.dispatchEvent(new Event('resize'));
    cancel.mockClear();
    room = 420;
    viewport.dispatchEvent(new Event('resize'));
    expect(cancel).toHaveBeenCalledTimes(1);
    cancel.mockClear();
    stop();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe('text for screen readers', () => {
  // A screen 300 px high in 400 px of room, with a hidden label of 40 px of text in a 1 px box,
  // after the content, as the kit's `.sk-visually-hidden` and the usual pattern lay it out.
  const withLabel = (style: string, size: number, inPart: boolean): number => {
    const box = document.createElement('div');
    const root = document.createElement('div');
    const part = document.createElement('div');
    const label = document.createElement('span');
    label.setAttribute('style', style);
    label.innerHTML = '<span style="overflow: hidden">a long label</span>';
    for (const el of [label, label.firstElementChild as Element]) {
      Object.defineProperties(el, {
        clientWidth: { value: size },
        clientHeight: { value: size },
        scrollHeight: { value: 40 },
      });
    }
    // The label's own box lies below the content: as a part of its own it would not fit.
    label.getBoundingClientRect = () => new DOMRect(0, 400, size, size);
    part.getBoundingClientRect = () => new DOMRect(0, 0, 100, 399);
    (inPart ? part : root).append(label);
    root.prepend(part);
    box.append(root);
    document.body.append(box);
    Object.defineProperty(box, 'clientHeight', { value: 400 });
    return settle(root, box, MG);
  };
  const usual = 'position: absolute; overflow: hidden; clip-path: inset(50%)';

  it.each([true, false])(
    'keeps the scale 1 with a visually hidden label (in a part: %s)',
    (in_) => {
      expect(withLabel(usual, 1, in_)).toBe(1);
      // The older pattern: a 1 px box that clips.
      expect(withLabel('overflow: hidden', 1, in_)).toBe(1);
    },
  );

  it('still counts what a box of its own size hides, clipped away or not', () => {
    expect(withLabel('overflow: hidden', 20, true)).toBeLessThan(1);
    expect(withLabel('overflow: hidden; clip-path: inset(100%)', 20, true)).toBeLessThan(1);
  });
});

describe('a list box wider than itself (v0.66.2)', () => {
  const listed = (content: number, child = 'table') => {
    const root = document.createElement('div');
    const list = document.createElement('div');
    list.className = 'sk-scroll-box';
    Object.defineProperty(list, 'clientWidth', { value: 200 });
    Object.defineProperty(list, 'scrollWidth', { value: content });
    list.append(document.createElement(child));
    root.append(list);
    document.body.append(root);
    return measure(root, root);
  };

  it('does not fit, as a list scrolls down and never sideways', () => {
    const found = listed(213);
    expect([found.wide, found.used > limitOf(found)]).toEqual([true, true]);
  });

  it('leaves a wider list without a table alone', () => {
    const found = listed(213, 'ul');
    expect(found.used > limitOf(found)).toBe(false);
  });

  it('counts nothing for content as wide as the box', () => {
    const found = listed(200);
    expect(found.used > limitOf(found)).toBe(false);
  });
});

describe('a list’s first row only at the floor (v0.66.2)', () => {
  // A part that is as high as the least height in force: two rows 120, the first one 80.
  const listed = (room: number) => {
    const s = screenOf(500, room);
    const part = s.root.firstElementChild as HTMLElement;
    part.setAttribute('data-sk-least', '120');
    part.setAttribute('data-sk-least-first', '80');
    part.style.minHeight = '120px';
    part.getBoundingClientRect = () => new DOMRect(0, 0, 100, parseFloat(part.style.minHeight));
    return { ...s, part };
  };

  it('gives way only where the screen is over at its floor, and starts again from both rows', () => {
    const { root, box, part } = listed(100);
    expect(settle(root, box, MG, CEILING)).toBe(MG);
    expect([part.style.minHeight, root.dataset['skFit']]).toEqual(['80px', 'fit']);
    expect(settle(root, box, MG, CEILING)).toBe(MG);
    expect(part.style.minHeight).toBe('80px');
    Object.defineProperty(box, 'clientHeight', { get: () => 200 });
    settle(root, box, MG, CEILING);
    expect([part.style.minHeight, part.hasAttribute('data-sk-least-given')]).toEqual([
      '120px',
      false,
    ]);
  });
});

describe('a box as high as its content has no height limit (v0.66.3, BACKLOG 175)', () => {
  // The part is 400 px at scale 1, in a box with 10 px of padding below. Where the box's height follows
  // its content, its clientHeight is the part's and the padding with it (the 2 px the fit adds too).
  const stage = (follows: boolean) => {
    const s = screenOf(0, 0);
    const part = s.root.firstElementChild as HTMLElement;
    const high = () => 400 * Number(s.root.style.getPropertyValue('--fit') || 1);
    s.box.style.paddingBottom = '10px';
    part.getBoundingClientRect = () => new DOMRect(0, 0, 100, high());
    const added = () => (s.box.style.paddingBottom.includes('calc') ? 2 : 0);
    Object.defineProperty(s.box, 'clientHeight', {
      get: () => (follows ? high() + 10 + added() : 450),
    });
    return s;
  };

  it('stands at the ceiling, not the floor, where nothing but its content gives the height', () => {
    const s = stage(true);
    expect(settle(s.root, s.box, MG, CEILING)).toBe(CEILING);
    expect(s.root.hasAttribute('data-sk-fit-floor')).toBe(false);
    expect(s.box.style.paddingBottom).toBe('10px');
  });

  it('keeps the limit of a box that has a height of its own', () => {
    const s = stage(false);
    expect(settle(s.root, s.box, MG, CEILING)).toBeCloseTo(1.1, 1);
  });
});

describe('the air under a part is room it takes (v0.66.3)', () => {
  it('counts a part’s bottom margin, so a screen that fits by its box alone shrinks', () => {
    const plain = screenOf(380, 400);
    expect(measure(plain.root, plain.box).used).toBe(380);
    expect(settle(plain.root, plain.box, MG)).toBe(1);
    const aired = screenOf(380, 400);
    (aired.root.firstElementChild as HTMLElement).style.marginBottom = '30px';
    expect(measure(aired.root, aired.box).used).toBe(410);
    expect(settle(aired.root, aired.box, MG)).toBeLessThan(1);
  });

  it('counts it for a part at the box’s edge too, after its natural height is read', () => {
    const flush = screenOf(400, 400);
    (flush.root.firstElementChild as HTMLElement).style.marginBottom = '12px';
    expect(measure(flush.root, flush.box).used).toBe(412);
  });
});
