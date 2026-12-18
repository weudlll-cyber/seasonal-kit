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

import { cutOf, holdBack, liftCuts, loweredOf, release, setCut } from './wholeRowsCut.js';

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

describe('the cut where lowering the box moves nothing (v0.66.2)', () => {
  const ended = () => {
    const parent = document.createElement('div');
    Object.defineProperty(parent, 'offsetHeight', { get: () => 100 });
    const box = boxed();
    parent.append(box);
    // As high as its `max-height` allows, 100 px without one.
    Object.defineProperty(box, 'offsetHeight', {
      get: () => parseFloat(box.style.maxHeight) || 100,
      configurable: true,
    });
    return { parent, box };
  };

  it('keeps the box’s height and gives the cut to its sign’s strip', () => {
    const { box } = ended();
    // A text for screen readers after the box takes no room and changes nothing.
    box.insertAdjacentHTML('afterend', '<span style="position: absolute">more</span>');
    setCut(box, 10, 100);
    expect([cutOf(box), loweredOf(box), box.style.maxHeight]).toEqual([10, 0, '']);
    expect(box.style.borderBottomWidth).toBe('calc(var(--sk-scroll-fade-height) + 10px)');
    release(box);
    expect(box.style.borderBottomWidth).toBe('');
  });

  it('leaves a box its least height holds, its sign’s strip as it was', () => {
    const { box } = ended();
    Object.defineProperty(box, 'offsetHeight', { get: () => 100 });
    setCut(box, 10, 100);
    expect([box.style.maxHeight, box.style.borderBottomWidth]).toEqual(['90px', '']);
    expect(loweredOf(box)).toBe(10);
  });

  it('leaves the border of a box that keeps its first rows as a least height', () => {
    const { box } = ended();
    box.style.setProperty('--sk-scroll-keep', '96px');
    setCut(box, 10, 100);
    expect([box.style.maxHeight, box.style.borderBottomWidth]).toEqual(['90px', '']);
  });

  it('lowers the box where something that takes room stands after it', () => {
    const { parent, box } = ended();
    const next = document.createElement('p');
    next.getClientRects = () => [new DOMRect()] as unknown as DOMRectList;
    parent.append(next);
    setCut(box, 10, 100);
    expect([box.style.maxHeight, box.style.borderBottomWidth]).toEqual(['90px', '']);
  });
});
