// @vitest-environment jsdom
/**
 * @file   src/fitGiveWay.test.ts
 * @brief  A part marked "gives way first" is dropped before any scale below 1 and stays where the screen fits at 1
 *         (v0.66.11, K207).
 *
 * Responsibility: `giveWay` drops the marked parts last first until the screen fits at 1 and says whether it read;
 *                 `settle` keeps the board where the room is enough at scale 1, drops it (scale 1) where it is not
 *                 but the rest fits, and drops it and shrinks only where the rest does not fit either; the next
 *                 fitting shows it again where the room grew; `clearFit` shows it again; two parts: only as many
 *                 are dropped as the fit at 1 needs; the result is the same whatever scale the last fitting
 *                 left (K203). jsdom has no layout: a part's height is given by its own rule.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { FIT_FLOORS, settle } from './fit.js';
import { GAVE_WAY, giveWay, GIVES_WAY, showAgain } from './fitGiveWay.js';
import { clearFit } from './fitScroll.js';

const { scale: FLOOR } = FIT_FLOORS['mini-games'];

afterEach(() => {
  document.body.replaceChildren();
});

interface Part {
  readonly el: HTMLElement;
  readonly height: (scale: number) => number;
}

// A screen whose fixed parts are laid out in a column: the main part is `main` px at scale 1 and shrinks with the
// scale; each board is `board` px and does not shrink, and gives way. A dropped part takes no height.
function screenOf(room: number, main: number, boards: readonly number[]) {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const parts: Part[] = [];
  const add = (height: (scale: number) => number, gives: boolean): HTMLElement => {
    const el = document.createElement('div');
    el.dataset['skFitFixed'] = '';
    if (gives) el.setAttribute(GIVES_WAY, '');
    el.textContent = 'content';
    parts.push({ el, height });
    root.append(el);
    // Each part stands below the ones before it.
    el.getBoundingClientRect = () => {
      const scale = Number.parseFloat(root.style.getPropertyValue('--fit')) || 1;
      let top = 40;
      for (const p of parts) {
        const h = p.el.hasAttribute(GAVE_WAY) ? 0 : p.height(scale);
        if (p.el === el)
          return el.hasAttribute(GAVE_WAY) ? new DOMRect(0, 0, 0, 0) : new DOMRect(0, top, 100, h);
        top += h;
      }
      return new DOMRect();
    };
    return el;
  };
  add((scale) => main * scale, false);
  const marked = boards.map((board) => add(() => board, true));
  box.append(root);
  document.body.append(box);
  let height = room;
  Object.defineProperty(box, 'clientHeight', { configurable: true, get: () => height });
  return { box, root, marked, grow: (h: number) => (height = h) };
}

describe('giveWay', () => {
  it('reads nothing and says so where no part is marked', () => {
    const root = document.createElement('div');
    let read = 0;
    expect(giveWay(root, () => (read += 1) > 0)).toBe(false);
    expect(read).toBe(0);
  });

  it('drops the last part first, and no more than the fit at 1 needs', () => {
    const root = document.createElement('div');
    const parts = [1, 2, 3].map(() => {
      const el = document.createElement('div');
      el.setAttribute(GIVES_WAY, '');
      root.append(el);
      return el;
    });
    let reads = 0;
    // Fits once two are dropped.
    const fits = (): boolean =>
      (reads += 1) > 0 && root.querySelectorAll(`[${GAVE_WAY}]`).length >= 2;
    expect(giveWay(root, fits)).toBe(true);
    expect(parts.map((p) => p.hasAttribute(GAVE_WAY))).toEqual([false, true, true]);
    showAgain(root);
    expect(root.querySelectorAll(`[${GAVE_WAY}]`).length).toBe(0);
  });

  it('keeps every part where the screen fits as it stands', () => {
    const root = document.createElement('div');
    const el = document.createElement('div');
    el.setAttribute(GIVES_WAY, '');
    root.append(el);
    expect(giveWay(root, () => true)).toBe(true);
    expect(el.hasAttribute(GAVE_WAY)).toBe(false);
  });

  it('drops them all, with no further reading, where nothing fits', () => {
    const root = document.createElement('div');
    for (let i = 0; i < 2; i += 1) {
      const el = document.createElement('div');
      el.setAttribute(GIVES_WAY, '');
      root.append(el);
    }
    let reads = 0;
    expect(giveWay(root, () => (reads += 1) < 0)).toBe(true);
    expect(root.querySelectorAll(`[${GAVE_WAY}]`).length).toBe(2);
    expect(reads).toBe(2);
  });
});

describe('a fitting with a part that gives way first', () => {
  it('keeps it where the screen fits at 1 with it', () => {
    const s = screenOf(600, 300, [200]);
    expect(settle(s.root, s.box, FLOOR, 1)).toBe(1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(false);
  });

  it('drops it, at scale 1, where the room is short with it but not without it', () => {
    const s = screenOf(450, 300, [200]);
    expect(settle(s.root, s.box, FLOOR, 1)).toBe(1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(true);
  });

  it('drops it and then shrinks where the rest does not fit either', () => {
    const s = screenOf(240, 300, [200]);
    const scale = settle(s.root, s.box, FLOOR, 1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(true);
    expect(scale).toBeLessThan(1);
    expect(scale).toBeGreaterThanOrEqual(FLOOR);
  });

  it('shows it again at the next fitting where the room grew, and scale 1 holds', () => {
    const s = screenOf(450, 300, [200]);
    settle(s.root, s.box, FLOOR, 1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(true);
    s.grow(600);
    expect(settle(s.root, s.box, FLOOR, 1)).toBe(1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(false);
  });

  it('drops only as many parts as the fit at 1 needs, the last first', () => {
    const s = screenOf(520, 300, [100, 200]);
    expect(settle(s.root, s.box, FLOOR, 1)).toBe(1);
    expect(s.marked.map((m) => m.hasAttribute(GAVE_WAY))).toEqual([false, true]);
  });

  it('finds the same on a refit whatever scale the last fitting left (K203)', () => {
    const s = screenOf(240, 300, [200]);
    const first = settle(s.root, s.box, FLOOR, 1);
    const again = settle(s.root, s.box, FLOOR, 1);
    expect(again).toBe(first);
    s.root.style.setProperty('--fit', '0.9');
    expect(settle(s.root, s.box, FLOOR, 1)).toBe(first);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(true);
  });

  it('lets clearFit show a dropped part again (a stopped fit leaves the screen whole)', () => {
    const s = screenOf(450, 300, [200]);
    settle(s.root, s.box, FLOOR, 1);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(true);
    clearFit(s.root, s.box);
    expect(s.marked[0]?.hasAttribute(GAVE_WAY)).toBe(false);
  });
});
