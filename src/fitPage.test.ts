// @vitest-environment jsdom
/**
 * @file   src/fitPage.test.ts
 * @brief  The page's fit reaches the bars without a write every element must hear (v0.64.0, v0.66.5).
 *
 * Responsibility: the value is written into the kit's own rule for the bars (../css/fit.css) through the
 *                 CSS object model, which a page policy without `unsafe-inline` allows (v0.66.5); where the
 *                 page holds no such rule, into a constructed sheet of the kit's, kept in a list a game gave
 *                 new sheets, and not on `<html>`'s style; a browser without them has the property on
 *                 `<html>` as before. jsdom takes its own sheets only: the sheet and the list are stated.
 * Depends on:     vitest, jsdom
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { publishFit, retractFit } from './fitPage.js';

const root = document.documentElement;

afterEach(async () => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'adoptedStyleSheets');
  await Promise.resolve();
});

describe('the page’s fit for the bars', () => {
  it('is in a rule for the kit’s bars, not on <html>’s style', async () => {
    const written: string[] = [];
    vi.stubGlobal(
      'CSSStyleSheet',
      class {
        replaceSync(text: string): void {
          written.push(text);
        }
      },
    );
    // The list a game gave its own sheet.
    Object.defineProperty(document, 'adoptedStyleSheets', {
      configurable: true,
      writable: true,
      value: [{}],
    });
    const screen = document.createElement('div');
    publishFit(screen, root, 1.25);
    expect(root.dataset['skFitPage']).toBe('1.25');
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
    expect(written).toEqual([
      ':where(.sk-header, .sk-game-bar, .sk-phase-strip) { --sk-fit-page: 1.25; }',
    ]);
    expect(document.adoptedStyleSheets).toHaveLength(2);
    retractFit(screen);
    await Promise.resolve();
    expect(written.at(-1)).toBe('');
    expect(root.dataset['skFitPage']).toBeUndefined();
  });

  it('is on <html> in a browser without constructed sheets', async () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
    const screen = document.createElement('div');
    publishFit(screen, root, 1.5);
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('1.5');
    retractFit(screen);
    await Promise.resolve();
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
  });
});

describe('the page’s fit, two screens one after the other', () => {
  it('is written once for two screens that publish the same value', async () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
    const [one, two] = [document.createElement('div'), document.createElement('div')];
    publishFit(one, root, 1.5);
    root.style.setProperty('--sk-fit-page', 'kept');
    // The second screen takes over with the same value: nothing is written again.
    publishFit(two, root, 1.5);
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('kept');
    retractFit(two);
    await Promise.resolve();
    expect(root.dataset['skFitPage']).toBeUndefined();
  });

  it('is not taken off where another screen publishes before the retraction ends', async () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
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

describe('the page’s fit in the kit’s own rule (v0.66.5)', () => {
  it('is written into the loaded rule through the CSS object model, not into a constructed sheet', async () => {
    const written: string[] = [];
    vi.stubGlobal(
      'CSSStyleSheet',
      class {
        replaceSync(text: string): void {
          written.push(text);
        }
      },
    );
    Object.defineProperty(document, 'adoptedStyleSheets', {
      configurable: true,
      writable: true,
      value: [],
    });
    const style = document.createElement('style');
    // Inside a group rule, as a game that layers the kit's sheet has it.
    style.textContent =
      '@media all { :where(.sk-header, .sk-game-bar, .sk-phase-strip) { --sk-fit-page: 1; } }';
    document.head.append(style);
    const screen = document.createElement('div');
    publishFit(screen, root, 1.4);
    const group = style.sheet?.cssRules[0] as CSSMediaRule;
    const rule = group.cssRules[0] as CSSStyleRule;
    expect(rule.style.getPropertyValue('--sk-fit-page')).toBe('1.4');
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
    expect(written).toEqual([]);
    retractFit(screen);
    await Promise.resolve();
    expect(rule.style.getPropertyValue('--sk-fit-page')).toBe('1');
    // The page's sheet goes: the next write looks again, finds no rule and takes the constructed sheet.
    style.remove();
    publishFit(screen, root, 1.2);
    expect(document.adoptedStyleSheets).toHaveLength(1);
    retractFit(screen);
    await Promise.resolve();
  });

  it('passes a sheet of another origin and rules that hold no slot, then falls back to <html>', async () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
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
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('1.3');
    retractFit(screen);
    await Promise.resolve();
    expect(root.style.getPropertyValue('--sk-fit-page')).toBe('');
    vi.restoreAllMocks();
  });
});
