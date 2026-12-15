// @vitest-environment jsdom
/**
 * @file   src/react/useLongWords.test.tsx
 * @brief  A result is marked to break anywhere only while something in it runs wide (v0.64.0).
 *
 * Responsibility: `useLongWords` marks the result `data-sk-wide` where it or a part of it is wider
 *                 inside than it is, looks again on a size change without the mark first, and takes
 *                 it off with the result. jsdom lays nothing out, so the widths are data attributes.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLongWords } from './useLongWords.js';

const sizes: { fire: () => void } = { fire: () => undefined };

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        sizes.fire = callback;
      }
      observe(): void {}
      disconnect(): void {}
    },
  );
  const read = (name: string) =>
    function width(this: Element): number {
      return Number(this.getAttribute(name) ?? 100);
    };
  vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(read('data-inside'));
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(read('data-wide'));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Result(p: { readonly inside: number }): ReactElement {
  const ref = useLongWords();
  return (
    <section ref={ref} data-testid="result">
      <div className="sk-result-places" data-inside={p.inside} />
    </section>
  );
}

const result = (): HTMLElement =>
  document.querySelector<HTMLElement>('[data-testid="result"]') ?? document.body;

describe('useLongWords', () => {
  it('marks a result with a part wider inside than it is', () => {
    render(<Result inside={180} />);
    expect(result().dataset['skWide']).toBe('');
  });

  it('leaves one that fits, and takes the mark off when the long word goes', () => {
    render(<Result inside={101} />);
    expect(result().dataset['skWide']).toBeUndefined();
    result().firstElementChild?.setAttribute('data-inside', '180');
    sizes.fire();
    expect(result().dataset['skWide']).toBe('');
    result().firstElementChild?.setAttribute('data-inside', '100');
    sizes.fire();
    expect(result().dataset['skWide']).toBeUndefined();
  });

  it('does nothing without a ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    render(<Result inside={180} />);
    expect(result().dataset['skWide']).toBeUndefined();
  });
});
