// @vitest-environment jsdom
/**
 * @file   src/fitScrollers.test.ts
 * @brief  What a part holds is read once, not at every measure (v0.64.2).
 *
 * Responsibility: `measure` keeps, per part, whether it is or holds a box that scrolls by design, until
 *                 a part is added or a class changes in it (the fit's own marks and inline styles do not
 *                 renew it); a flex part styled inline keeps its `flex-grow` through a measure.
 *                 jsdom lays nothing out: the boxes and their sizes are stated.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { measure } from './fitMeasure.js';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function size(el: Element, name: 'scrollHeight' | 'clientHeight', value: number): void {
  Object.defineProperty(el, name, { configurable: true, get: () => value });
}

// A box 600 px high, a flex column: a stage that grows over a bar of 50 px.
function column(inside = ''): { root: HTMLElement; box: HTMLElement; stage: HTMLElement } {
  const box = document.createElement('div');
  box.style.display = 'flex';
  box.style.flexDirection = 'column';
  box.innerHTML = `<div style="flex-grow: 1">${inside}</div><nav></nav>`;
  document.body.append(box);
  const [stage, bar] = [...box.children] as [HTMLElement, HTMLElement];
  const tall = (): number => (stage.style.getPropertyValue('flex') === '' ? 550 : 200);
  size(box, 'clientHeight', 600);
  stage.getBoundingClientRect = () => new DOMRect(0, 0, 100, tall());
  bar.getBoundingClientRect = () => new DOMRect(0, tall(), 100, 50);
  return { root: box, box, stage };
}

describe('what a part holds is read once, not at every measure (v0.64.2)', () => {
  it('reads the style of what is in a part once, not at every measure, until the part changes', () => {
    const { root, box, stage } = column('<ul></ul>');
    const reads = vi.spyOn(window, 'getComputedStyle');
    measure(root, box);
    const first = reads.mock.calls.length;
    measure(root, box);
    const second = reads.mock.calls.length - first;
    expect(second).toBeLessThan(first);
    // The fit's own marks and inline styles do not renew it.
    stage.setAttribute('data-sk-fit-scale', '0.8');
    stage.style.setProperty('--fit', '0.8');
    const third = reads.mock.calls.length;
    measure(root, box);
    expect(reads.mock.calls.length - third).toBe(second);
    // A part added to it renews the answer, and so does a class changed in it.
    stage.append(document.createElement('ol'));
    const fourth = reads.mock.calls.length;
    measure(root, box);
    expect(reads.mock.calls.length - fourth).toBeGreaterThan(second);
    stage.querySelector('ul')?.setAttribute('class', 'now');
    const fifth = reads.mock.calls.length;
    measure(root, box);
    expect(reads.mock.calls.length - fifth).toBeGreaterThan(second);
    // A box that scrolls by design in it: the next measure sees it.
    stage.querySelector('ul')?.style.setProperty('overflow-y', 'auto');
    stage.querySelector('ul')?.setAttribute('class', 'again');
    expect(measure(root, box).used).toBe(600);
    reads.mockRestore();
  });
});
