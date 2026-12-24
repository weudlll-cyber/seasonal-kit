// @vitest-environment jsdom
/**
 * @file   src/fitGrow.test.ts
 * @brief  The grid a fitted root is a row of takes its content's height in the phone view (K168, v0.60.3).
 *
 * Responsibility: `growGrid` marks the root's parent `data-sk-fit-grow` in the phone view where the parent
 *                 is a grid and not the box; in the desktop view, for a parent that is no grid, for the box
 *                 itself and for a root with no parent it marks nothing, and a later call takes back what
 *                 an earlier one marked (the view changed); `releaseGrid` takes the mark off. The browser's
 *                 proof, a root that was 0 px high, is ../showcase/fitGuaranteeGrid.spec.ts.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it } from 'vitest';

import { growGrid, releaseGrid } from './fitGrow.js';

afterEach(() => {
  document.documentElement.removeAttribute('data-sk-view');
  document.body.replaceChildren();
});

function rowOf(display: string): { root: HTMLElement; grid: HTMLElement; box: HTMLElement } {
  const box = document.createElement('div');
  const grid = document.createElement('div');
  const root = document.createElement('div');
  grid.style.display = display;
  grid.append(root);
  box.append(grid);
  document.body.append(box);
  return { root, grid, box };
}

const view = (name: string): void => {
  document.documentElement.setAttribute('data-sk-view', name);
};

describe('growGrid', () => {
  it('marks the grid a root is a row of in the phone view, and release takes it off', () => {
    view('phone');
    const { root, grid, box } = rowOf('grid');
    growGrid(root, box);
    expect(grid.hasAttribute('data-sk-fit-grow')).toBe(true);
    releaseGrid(root);
    expect(grid.hasAttribute('data-sk-fit-grow')).toBe(false);
  });

  it('marks an inline grid too', () => {
    view('phone');
    const { root, grid, box } = rowOf('inline-grid');
    growGrid(root, box);
    expect(grid.hasAttribute('data-sk-fit-grow')).toBe(true);
  });

  it('marks nothing in the desktop view, and takes back a mark when the view changes', () => {
    view('phone');
    const { root, grid, box } = rowOf('grid');
    growGrid(root, box);
    view('desktop');
    growGrid(root, box);
    expect(grid.hasAttribute('data-sk-fit-grow')).toBe(false);
  });

  it('marks nothing for a parent that is no grid, or is the box itself', () => {
    view('phone');
    const flex = rowOf('flex');
    growGrid(flex.root, flex.box);
    expect(flex.grid.hasAttribute('data-sk-fit-grow')).toBe(false);
    const own = rowOf('grid');
    growGrid(own.root, own.grid);
    expect(own.grid.hasAttribute('data-sk-fit-grow')).toBe(false);
  });

  it('marks nothing for a root with no parent', () => {
    view('phone');
    const root = document.createElement('div');
    expect(() => {
      growGrid(root, document.body);
    }).not.toThrow();
  });
});
