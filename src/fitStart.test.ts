// @vitest-environment jsdom
/**
 * @file   src/fitStart.test.ts
 * @brief  A screen's scale does not depend on how it was reached (v0.66.7).
 *
 * Responsibility: a fitting that cannot answer from the last scale searches as a load does, at the same scales;
 *                 and the root carries its mark before the first reading, so the text sizes that follow `--fit`
 *                 (../css/fit.css) are in force while the first fitting reads. jsdom lays nothing out: the part's
 *                 height is set by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIT_FLOORS, settle } from './fit.js';

const { scale: FLOOR, ceiling: CEILING } = FIT_FLOORS['mini-games'];

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

// A screen with one part of `natural` px at scale 1 that shrinks with it, in a box `room` px high; `tried` gives
// the scales `--fit` was set to since its last call, `marks` what the root's mark was at each reading.
function screenOf(natural: number, room: number) {
  const box = document.createElement('div');
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  part.textContent = 'content';
  root.append(part);
  box.append(root);
  box.style.overflowY = 'auto';
  document.body.append(box);
  const size = { natural, room };
  Object.defineProperty(box, 'clientHeight', { get: () => size.room });
  const marks: Array<string | undefined> = [];
  part.getBoundingClientRect = () => {
    marks.push(root.dataset['skFitScale']);
    return new DOMRect(
      0,
      0,
      100,
      size.natural * (parseFloat(root.style.getPropertyValue('--fit')) || 1),
    );
  };
  const writes = vi.spyOn(root.style, 'setProperty');
  const tried = (): string[] => {
    const values = writes.mock.calls.filter(([name]) => name === '--fit').map(([, value]) => value);
    writes.mockClear();
    return values as string[];
  };
  return { box, root, size, tried, marks };
}

describe('a fitting that the last scale does not answer is a load (v0.66.7)', () => {
  // The size a screen takes is not quite smooth in the scale: two searches that began at different scales
  // ended on different ones (Seasonal Target's result: 0.9 after a taller window, 0.95 after a load).
  it.each([
    ['a part that grew', 540, 400],
    ['a lower box', 500, 330],
    ['a higher box', 500, 560],
  ])('tries the scales a load of the new screen tries, after %s', (_name, natural, room) => {
    const s = screenOf(500, 400);
    settle(s.root, s.box, FLOOR, CEILING);
    Object.assign(s.size, { natural, room });
    s.tried();
    settle(s.root, s.box, FLOOR, CEILING);
    const load = screenOf(natural, room);
    load.tried();
    settle(load.root, load.box, FLOOR, CEILING);
    expect(s.tried()).toEqual(load.tried());
  });
});

describe('the root is marked before its first reading (v0.66.7)', () => {
  it('has data-sk-fit-scale at every reading of a new screen, so --fit reaches the text sizes', () => {
    const s = screenOf(500, 400);
    settle(s.root, s.box, FLOOR, CEILING);
    expect(s.marks.length).toBeGreaterThan(0);
    expect(s.marks.every((mark) => mark !== undefined)).toBe(true);
  });
});
