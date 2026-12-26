// @vitest-environment jsdom
/**
 * @file   src/refit.test.ts
 * @brief  The fonts are heard in one place: one listener for everyone that waits (K261).
 *
 * Responsibility: `whenFonts` puts one `loadingdone` listener on the document's fonts however many wait, calls each
 *                 of them when more fonts have loaded, takes the listener off with the last one, and does nothing
 *                 in a DOM without a font set; `afterFit` redos are among them and `refitted` runs them too.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { afterFit, refitted, whenFonts } from './refit.js';

function fontSet(): {
  added: string[];
  removed: string[];
  load: () => void;
  ready: () => Promise<void>;
} {
  const heard: Array<() => void> = [];
  const added: string[] = [];
  const removed: string[] = [];
  let settle = (): void => undefined;
  const ready = new Promise<void>((resolve) => {
    settle = resolve;
  });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      ready,
      addEventListener: (type: string, run: () => void) => {
        added.push(type);
        heard.push(run);
      },
      removeEventListener: (type: string) => {
        removed.push(type);
      },
    },
  });
  return {
    added,
    removed,
    load: () => {
      for (const run of heard) run();
    },
    ready: async () => {
      settle();
      await ready;
    },
  };
}

afterEach(() => {
  Reflect.deleteProperty(document, 'fonts');
});

describe('whenFonts', () => {
  it('keeps one listener for all that wait, calls each of them, and ends with the last', () => {
    const fonts = fontSet();
    const [one, two] = [vi.fn(), vi.fn()];
    const stopOne = whenFonts(one);
    const stopTwo = whenFonts(two);
    expect(fonts.added).toEqual(['loadingdone']);
    fonts.load();
    expect([one, two].map((f) => f.mock.calls.length)).toEqual([1, 1]);
    stopOne();
    fonts.load();
    expect([one, two].map((f) => f.mock.calls.length)).toEqual([1, 2]);
    expect(fonts.removed).toEqual([]);
    stopTwo();
    expect(fonts.removed).toEqual(['loadingdone']);
  });

  it('calls each that still waits once the fonts that were loading have (ready)', async () => {
    const fonts = fontSet();
    const [one, two] = [vi.fn(), vi.fn()];
    const stopOne = whenFonts(one);
    const stopTwo = whenFonts(two);
    stopOne();
    await fonts.ready();
    expect([one, two].map((f) => f.mock.calls.length)).toEqual([0, 1]);
    stopTwo();
  });

  it('does nothing in a DOM without a font set', () => {
    const redo = vi.fn();
    const stop = whenFonts(redo);
    expect(() => {
      stop();
    }).not.toThrow();
    expect(redo).not.toHaveBeenCalled();
  });
});

describe('afterFit', () => {
  it('runs its redo after a fitting of the box and when more fonts have loaded, until taken off', () => {
    const fonts = fontSet();
    const box = document.createElement('div');
    const redo = vi.fn();
    const off = afterFit(box, redo);
    refitted(box, box);
    expect(redo).toHaveBeenCalledTimes(1);
    fonts.load();
    expect(redo).toHaveBeenCalledTimes(2);
    off();
    refitted(box, box);
    fonts.load();
    expect(redo).toHaveBeenCalledTimes(2);
    expect(fonts.removed).toEqual(['loadingdone']);
  });
});
