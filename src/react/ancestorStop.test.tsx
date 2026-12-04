// @vitest-environment jsdom
/**
 * @file   src/react/ancestorStop.test.tsx
 * @brief  The scrolling ancestor a box leaves with nothing to focus (v0.52.1).
 *
 * Responsibility: while the watched box scrolls it is the ancestor's focusable content, so the
 *                 ancestor gets no stop; when the box stops scrolling (and stops being a stop) an
 *                 ancestor that still scrolls and holds nothing focusable gets `tabindex="0"`,
 *                 unnamed; it is released again when something focusable is in it (the box
 *                 scrolling again, a button), when it stops scrolling and when the box goes; an
 *                 ancestor that does not scroll, one the game already made a stop, and the page
 *                 are left alone. Heights are stated by the test; jsdom lays nothing out.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render, screen } from '@testing-library/react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollTabStop } from './useScrollTabStop.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function high(
    this: Element,
  ) {
    return Number(this.getAttribute('data-content') ?? 100);
  });
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(
    () => [{}] as unknown as DOMRectList,
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The box scrolls (or clips) as `overflow` says; the column around it holds `content` px.
function Column(p: {
  readonly overflow: CSSProperties['overflowY'];
  readonly content?: number;
  readonly outer?: CSSProperties['overflowY'];
  readonly children?: ReactNode;
  readonly outerStop?: boolean;
}): ReactElement {
  const box = useScrollTabStop();
  return (
    <div
      data-testid="outer"
      data-content={p.content ?? 500}
      style={{ overflowY: p.outer ?? 'auto' }}
      tabIndex={p.outerStop === true ? 0 : undefined}
    >
      <div ref={box} data-testid="box" data-content="300" style={{ overflowY: p.overflow }} />
      {p.children}
    </div>
  );
}

const tab = (id: string): string | null => screen.getByTestId(id).getAttribute('tabindex');
const mark = (id: string): boolean => screen.getByTestId(id).hasAttribute('data-sk-ancestor-stop');

describe('a scrolling ancestor with nothing to focus', () => {
  it('has no stop of its own while the box in it is one', () => {
    render(<Column overflow="auto" />);
    expect([tab('box'), tab('outer'), mark('outer')]).toEqual(['0', null, false]);
  });

  it('becomes a stop, marked and unnamed, when the box stops scrolling', () => {
    const view = render(<Column overflow="auto" />);
    view.rerender(<Column overflow="hidden" />);
    return Promise.resolve().then(() => {
      expect([tab('box'), tab('outer'), mark('outer')]).toEqual([null, '0', true]);
      const outer = screen.getByTestId('outer');
      expect([outer.getAttribute('role'), outer.getAttribute('aria-label')]).toEqual([null, null]);
    });
  });

  it('is a stop at once where the box never scrolled', () => {
    render(<Column overflow="hidden" />);
    expect([tab('outer'), mark('outer')]).toEqual(['0', true]);
  });

  it('is released when the box scrolls again, or when something focusable is in it', async () => {
    const view = render(<Column overflow="hidden" />);
    view.rerender(<Column overflow="auto" />);
    await Promise.resolve();
    expect([tab('outer'), mark('outer')]).toEqual([null, false]);
    view.rerender(<Column overflow="hidden" />);
    await Promise.resolve();
    expect(tab('outer')).toBe('0');
    view.rerender(
      <Column overflow="auto">
        <button type="button">Go</button>
      </Column>,
    );
    await Promise.resolve();
    view.rerender(
      <Column overflow="hidden">
        <button type="button">Go</button>
      </Column>,
    );
    await Promise.resolve();
    expect([tab('outer'), mark('outer')]).toEqual([null, false]);
  });

  it('is released when the box goes', () => {
    const view = render(<Column overflow="hidden" />);
    const outer = screen.getByTestId('outer');
    expect(outer.getAttribute('tabindex')).toBe('0');
    view.unmount();
    expect([outer.getAttribute('tabindex'), outer.hasAttribute('data-sk-ancestor-stop')]).toEqual([
      null,
      false,
    ]);
  });
});

describe('an ancestor that is left alone', () => {
  it('does not scroll: its content fits, or its overflow clips', () => {
    const { unmount } = render(<Column overflow="hidden" content={100} />);
    expect(tab('outer')).toBeNull();
    unmount();
    render(<Column overflow="hidden" outer="hidden" />);
    expect(tab('outer')).toBeNull();
  });

  it('is a stop the game made already: kept, and not marked as the kit’s', () => {
    const view = render(<Column overflow="hidden" outerStop />);
    expect([tab('outer'), mark('outer')]).toEqual(['0', false]);
    view.unmount();
  });

  it('is never the page: the walk stops at the body', () => {
    render(<Column overflow="hidden" />);
    expect([
      document.body.hasAttribute('tabindex'),
      document.documentElement.hasAttribute('tabindex'),
    ]).toEqual([false, false]);
  });
});
