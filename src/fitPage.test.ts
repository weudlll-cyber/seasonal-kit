// @vitest-environment jsdom
/**
 * @file   src/fitPage.test.ts
 * @brief  The page's fit reaches the bars without a write every element must hear (v0.64.0).
 *
 * Responsibility: where the browser has constructed style sheets, the value is in one rule for the
 *                 kit's bars and not on `<html>`'s style; the sheet is kept in a list a game gave new
 *                 sheets; a browser without them has the property on `<html>` as before.
 *                 jsdom takes its own sheets only: the sheet and the list are stated.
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

describe('the page\u2019s fit for the bars', () => {
  it('is in a rule for the kit\u2019s bars, not on <html>\u2019s style', async () => {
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
