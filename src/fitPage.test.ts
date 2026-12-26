// @vitest-environment jsdom
/**
 * @file   src/fitPage.test.ts
 * @brief  The page's fit reaches the bars without a write every element must hear (v0.64.0, v0.66.5).
 *
 * Responsibility: the value is written into the kit's own rule for the bars (../css/fit.css) through the
 *                 CSS object model, which a page policy without `unsafe-inline` allows (v0.66.5), and nowhere
 *                 else: not on `<html>`'s style, in no constructed sheet; where the page holds no readable rule
 *                 of the kit's the attribute is still set and nothing else is written (K261). jsdom takes its
 *                 own sheets only: the rule is a `<style>` the test adds, with the text of the real rule read from
 *                 ../css/fit.css.
 * Depends on:     vitest, jsdom, ../css/fit.css
 * Source:         new in the kit (prototype "simple fit", K261).
 */
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { publishFit, retractFit } from './fitPage.js';

const root = document.documentElement;
// The kit's real rule for the slot, as ../css/fit.css has it (a change to that rule is a change here).
const RULE =
  /:where\(\.sk-header[^{]*\{\s*--sk-fit-page: 1;\s*\}/.exec(
    readFileSync('css/fit.css', 'utf8'),
  )?.[0] ?? '';

// The kit's rule in a sheet of the page, and the rule itself.
function kitSheet(css = RULE): { style: HTMLStyleElement; rule: () => CSSStyleRule } {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  return { style, rule: () => style.sheet?.cssRules[0] as CSSStyleRule };
}

afterEach(async () => {
  document.head.innerHTML = '';
  vi.restoreAllMocks();
  await Promise.resolve();
});

describe('the page’s fit for the bars', () => {
  it('has the kit’s slot rule to write into, in ../css/fit.css', () => {
    expect(RULE).toMatch(/^:where\(\.sk-header, \.sk-game-bar, \.sk-phase-strip\)/);
  });

  it('is in the kit’s rule for the bars, not on <html>’s style, and goes back to 1 when taken off', async () => {
    const { rule } = kitSheet();
    const screen = document.createElement('div');
    publishFit(screen, root, 1.25);
    expect(root.dataset['skFitPage']).toBe('1.25');
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('1.25');
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
    retractFit(screen);
    await Promise.resolve();
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('1');
    expect(root.dataset['skFitPage']).toBeUndefined();
  });

  it('is found inside a group rule, as a game that layers the kit’s sheet has it', async () => {
    const { style } = kitSheet(`@media all { ${RULE} }`);
    const screen = document.createElement('div');
    publishFit(screen, root, 1.4);
    const group = style.sheet?.cssRules[0] as CSSMediaRule;
    expect((group.cssRules[0] as CSSStyleRule).style.getPropertyValue('--sk-fit-page')).toBe('1.4');
    retractFit(screen);
    await Promise.resolve();
  });

  it('writes nowhere but the attribute where the page holds no readable rule of the kit’s', async () => {
    const unreadable = {
      get cssRules(): never {
        throw new DOMException('cross-origin', 'SecurityError');
      },
    };
    const plain = { cssRules: [{ style: { getPropertyValue: () => '' } }, {}] };
    vi.spyOn(document, 'styleSheets', 'get').mockReturnValue([
      unreadable,
      plain,
    ] as unknown as StyleSheetList);
    const screen = document.createElement('div');
    publishFit(screen, root, 1.3);
    expect(root.dataset['skFitPage']).toBe('1.3');
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
    retractFit(screen);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBeUndefined();
  });

  it('looks again for the rule after the page’s sheet is gone', async () => {
    const first = kitSheet();
    const screen = document.createElement('div');
    publishFit(screen, root, 1.4);
    first.style.remove();
    const second = kitSheet();
    publishFit(screen, root, 1.2);
    expect(second.rule().style.getPropertyValue('--sk-fit-page')).toBe('1.2');
    retractFit(screen);
    await Promise.resolve();
  });
});

describe('the page’s fit follows the box', () => {
  // A box of a size of its own, the window being jsdom's 1024 x 768.
  const boxOf = (width: number, height: number): HTMLElement => {
    const box = document.createElement('div');
    Object.defineProperty(box, 'clientWidth', { value: width });
    Object.defineProperty(box, 'clientHeight', { value: height });
    return box;
  };

  it('is taken off when the screen’s box no longer fills the page, and given back when it does again', async () => {
    const { rule } = kitSheet();
    const screen = document.createElement('div');
    publishFit(screen, boxOf(1024, 768), 1.5);
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('1.5');
    // The window grew round the same box (a capture of the whole page does), the scale did not change.
    publishFit(screen, boxOf(1024, 200), 1.5);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBeUndefined();
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('1');
    publishFit(screen, boxOf(1024, 768), 1.5);
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('1.5');
    retractFit(screen);
    await Promise.resolve();
  });

  it('is not taken off by a screen that never published', async () => {
    kitSheet();
    const [one, two] = [document.createElement('div'), document.createElement('div')];
    publishFit(one, boxOf(1024, 768), 1.25);
    publishFit(two, boxOf(100, 100), 1.5);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBe('1.25');
    retractFit(one);
    await Promise.resolve();
  });
});

describe('the page’s fit, two screens one after the other', () => {
  it('is written once for two screens that publish the same value', async () => {
    const { rule } = kitSheet();
    const [one, two] = [document.createElement('div'), document.createElement('div')];
    publishFit(one, root, 1.5);
    rule().style.setProperty('--sk-fit-page', 'kept');
    // The second screen takes over with the same value: nothing is written again.
    publishFit(two, root, 1.5);
    expect(rule().style.getPropertyValue('--sk-fit-page')).toBe('kept');
    retractFit(two);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBeUndefined();
  });

  it('is not taken off where another screen publishes before the retraction ends', async () => {
    kitSheet();
    const [one, two] = [document.createElement('div'), document.createElement('div')];
    publishFit(one, root, 1.5);
    retractFit(one);
    publishFit(two, root, 1.25);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBe('1.25');
    retractFit(two);
    await Promise.resolve();
  });
});
