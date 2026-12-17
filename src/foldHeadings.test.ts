// @vitest-environment jsdom
/**
 * @file   src/foldHeadings.test.ts
 * @brief  The fold never cuts a part's heading (v0.65.0).
 *
 * Responsibility: `watchFold` widens the box's strip up to the start of a part the foot would cut before the
 *                 end of its first row, and takes it back; leaves a part that shows its first row, one more
 *                 than half the view high and a box that does not scroll alone. jsdom lays nothing out: the
 *                 places are set by hand. A real browser: showcase/foldHeadings.spec.ts.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { watchFold } from './foldHeadings.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const rect = (top: number, bottom: number): DOMRect => ({ top, bottom }) as DOMRect;

// A box 0 to `foot` px over a part that starts at `part` with its first row ending at `row`.
function boxOf(part: number, row: number, foot = 200, scrolls = true) {
  document.body.innerHTML =
    '<div id="box"><div></div><div id="part"><h2>All cases</h2><ol><li></li></ol></div></div>';
  const box = document.getElementById('box') as HTMLElement;
  if (scrolls) box.dataset['skScrolls'] = 'true';
  box.style.borderBottom = '20px solid';
  box.getBoundingClientRect = () => rect(0, foot + 20);
  (document.getElementById('part') as HTMLElement).getBoundingClientRect = () => rect(part, row);
  (box.querySelector('li') as HTMLElement).getBoundingClientRect = () => rect(part, row);
  return box;
}

describe('watchFold', () => {
  it('ends the box above a part whose first row the foot would cut, and takes it back', () => {
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
    expect(box.style.borderBottomWidth).toBe('20px');
  });

  it('cuts the first row where the heading is whole and a sixth of the view would stay blank', () => {
    // 50 of 220 px blank: the heading ends above the foot (175) or is cut itself (210).
    for (const [head, strip] of [
      [175, '20px'],
      [210, '70px'],
    ] as const) {
      const box = boxOf(150, 230);
      (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(150, head);
      const stop = watchFold(box);
      expect(box.style.borderBottomWidth).toBe(strip);
      stop();
    }
  });

  it('leaves a part that shows its first row, a high part and a box that does not scroll', () => {
    for (const box of [boxOf(100, 150), boxOf(80, 300), boxOf(180, 230, 200, false)]) {
      watchFold(box)();
      expect(box.style.borderBottomWidth).toBe('20px');
    }
  });
});

describe('watchFold in other layouts', () => {
  it('does nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const box = boxOf(180, 230);
    watchFold(box)();
    expect(box.style.borderBottomWidth).toBe('20px');
  });

  it('takes a heading that is not the first of its part, and one without a row after it', () => {
    document.body.innerHTML = '<div id="box"><div><p></p><h2>end</h2></div></div>';
    const box = document.getElementById('box') as HTMLElement;
    box.dataset['skScrolls'] = 'true';
    box.style.borderBottom = '20px solid';
    box.getBoundingClientRect = () => rect(0, 220);
    (box.querySelector('h2') as HTMLElement).getBoundingClientRect = () => rect(190, 215);
    const stop = watchFold(box);
    expect(box.style.borderBottomWidth).toBe('30px');
    stop();
  });
});

describe('watchFold after new content', () => {
  it('looks again once in the next frame', async () => {
    const due: Array<() => void> = [];
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => due.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    const box = boxOf(180, 230);
    const stop = watchFold(box);
    box.append(document.createElement('p'));
    await Promise.resolve();
    box.append(document.createElement('p'));
    await Promise.resolve();
    expect(due).toHaveLength(1);
    for (const run of due) run();
    expect(box.style.borderBottomWidth).toBe('40px');
    stop();
  });
});
