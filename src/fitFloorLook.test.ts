// @vitest-environment jsdom
/**
 * @file   src/fitFloorLook.test.ts
 * @brief  A fitting that ends over at its floor is looked at once more (v0.67.0).
 *
 * Responsibility: at the floor the lists give way to their first row and the root scrolls, which frees room that no
 *                 size change tells of (the strip's border once made one: a size the fit then fitted again by
 *                 accident). `watchFit` asks for one more fitting in the next frame, as the fit's own echo, and that
 *                 look asks for no other. jsdom lays nothing out: the heights are set by hand.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (found in Bingo's cut screen, 0.6 against 1.0).
 */
import { afterEach, expect, it, vi } from 'vitest';

import { FLOORS, watchFit } from './fit.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('looks once more after a fitting that ends over at its floor, and only once', () => {
  vi.stubGlobal('ResizeObserver', undefined);
  vi.stubGlobal('MutationObserver', undefined);
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  // A part of 1000 px at scale 1 in a box of 400: over at the floor.
  const box = document.createElement('div');
  box.style.overflowY = 'auto';
  const root = document.createElement('div');
  const part = document.createElement('div');
  part.dataset['skFitFixed'] = '';
  root.append(part);
  box.append(root);
  document.body.append(box);
  Object.defineProperty(box, 'clientHeight', { get: () => 400 });
  let reads = 0;
  part.getBoundingClientRect = () => {
    reads += 1;
    const scale = parseFloat(root.style.getPropertyValue('--fit')) || 1;
    return new DOMRect(0, 0, 100, 1000 * scale);
  };
  const stop = watchFit(root, false, { grow: false });
  expect(root.dataset['skFitScale']).toBe(String(FLOORS.scale));
  const first = reads;
  // Every frame asked for runs; the look asks for no look of its own, so the frames end.
  for (let pass = 0; pass < 10 && frames.length > 0; pass += 1) {
    for (const run of frames.splice(0)) run(0);
  }
  expect(frames).toHaveLength(0);
  expect(reads).toBeGreaterThan(first);
  stop();
});
