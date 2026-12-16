// @vitest-environment jsdom
/**
 * @file   src/wholeRowsCut.test.ts
 * @brief  A whole-rows cut lowers its box, keeps the game's own height, and is lifted for the fit.
 *
 * Responsibility: `setCut`, `holdBack`, `release` and `liftCuts`.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { cutOf, holdBack, liftCuts, release, setCut } from './wholeRowsCut.js';

const boxed = (): HTMLElement => {
  const box = document.createElement('div');
  box.className = 'sk-scroll-box';
  return box;
};

describe('the cut', () => {
  it('lowers the box, says by how much, and gives the own height back', () => {
    const box = boxed();
    box.style.maxHeight = '20rem';
    setCut(box, 0, 100);
    expect([cutOf(box), box.style.maxHeight]).toEqual([0, '20rem']);
    setCut(box, 10, 100);
    expect([cutOf(box), box.style.maxHeight]).toEqual([10, '90px']);
    release(box);
    expect([cutOf(box), box.style.maxHeight]).toEqual([0, '20rem']);
  });

  it('hides the rows it holds back and leaves every size; release shows them as they were', () => {
    const box = boxed();
    const [own, plain] = [document.createElement('p'), document.createElement('p')];
    own.style.visibility = 'visible';
    box.append(own, plain);
    holdBack(box, []);
    expect(plain.style.visibility).toBe('');
    holdBack(box, [own, plain]);
    expect([own.style.visibility, plain.style.visibility, box.getAttribute('style')]).toEqual([
      'hidden',
      'hidden',
      null,
    ]);
    release(box);
    expect([own.style.visibility, plain.style.visibility]).toEqual(['visible', '']);
  });

  it('is lifted from every cut box for the fit, and put back', () => {
    const root = document.createElement('div');
    const outer = boxed();
    const inner = boxed();
    const uncut = boxed();
    outer.append(inner, uncut);
    root.append(outer);
    setCut(outer, 10, 100);
    setCut(inner, 5, 50);
    const recut = liftCuts(root, outer);
    expect([outer.style.maxHeight, inner.style.maxHeight, uncut.style.maxHeight]).toEqual([
      '',
      '',
      '',
    ]);
    recut();
    expect([outer.style.maxHeight, inner.style.maxHeight]).toEqual(['90px', '45px']);
  });
});
