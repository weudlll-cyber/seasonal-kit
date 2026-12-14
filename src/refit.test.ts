// @vitest-environment jsdom
/**
 * @file   src/refit.test.ts
 * @brief  The list of what scroll boxes redo after a fit (v0.64.0).
 *
 * Responsibility: `refitted` runs the fitted box's, the root's and each inner scroll box's redos,
 *                 once each and in the order they were put there; a taken-off one no longer runs.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { afterFit, refitted } from './refit.js';

describe('refit', () => {
  it('runs the box, the root and the scroll boxes in it, each in the order given', () => {
    const box = document.createElement('div');
    box.innerHTML = '<div><div class="sk-scroll-box"></div><div></div></div>';
    const root = box.firstElementChild as HTMLElement;
    const [inner, plain] = [...root.children] as [HTMLElement, HTMLElement];
    const seen: string[] = [];
    const note = (word: string) => (): void => {
      seen.push(word);
    };
    afterFit(box, note('box'));
    afterFit(inner, note('marks'));
    const off = afterFit(inner, note('cut'));
    afterFit(plain, note('never'));
    refitted(root, box);
    expect(seen).toEqual(['box', 'marks', 'cut']);
    off();
    seen.length = 0;
    refitted(root, root);
    expect(seen).toEqual(['marks']);
  });

  it('runs a redo when the fonts have loaded, until it is taken off', () => {
    const fonts = new EventTarget();
    Object.defineProperty(document, 'fonts', { configurable: true, value: fonts });
    let ran = 0;
    const off = afterFit(document.createElement('div'), () => {
      ran += 1;
    });
    fonts.dispatchEvent(new Event('loadingdone'));
    off();
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(ran).toBe(1);
    delete (document as { fonts?: unknown }).fonts;
  });
});
