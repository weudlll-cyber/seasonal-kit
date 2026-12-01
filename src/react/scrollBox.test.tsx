// @vitest-environment jsdom
/**
 * @file   src/react/scrollBox.test.tsx
 * @brief  The kit's scrolling box knows whether its content continues below ("More below").
 *
 * Responsibility: `ScrollBox` has the class `sk-scroll-box` (and its caller's) and marks
 *                 `data-sk-more` true while content lies below the visible part, false at the end
 *                 and when nothing is cut (a long list shows the sign, a short one does not; jsdom
 *                 has no layout, so the box's metrics are set by hand); content that arrives
 *                 without a scroll or a resize is noticed; while more lies below, the box is
 *                 described for screen readers, with the caller's own description kept; the
 *                 caller's `ref` is filled; and nothing is marked without a ResizeObserver. The
 *                 stylesheet and the real layout: showcase/scroll-box.spec.ts.
 * Depends on:     vitest, @testing-library/react
 * Source:         seasonal-bingo-royale apps/web/src/components/scrollBox.test.tsx at 829864a, for
 *                 the kit's component.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScrollBox } from './ScrollBox.js';

class FakeObserver {
  observe(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', FakeObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function boxWith(metrics: { scrollHeight: number; clientHeight: number }): HTMLElement {
  render(<ScrollBox data-testid="box">rows</ScrollBox>);
  const box = screen.getByTestId('box');
  for (const [k, v] of Object.entries(metrics)) {
    Object.defineProperty(box, k, { value: v, configurable: true });
  }
  return box;
}

const scrolled = (box: HTMLElement): void => {
  act(() => {
    fireEvent.scroll(box);
  });
};

describe('ScrollBox', () => {
  it('says there is more while content lies below the visible part (a long list)', () => {
    const box = boxWith({ scrollHeight: 400, clientHeight: 300 });
    scrolled(box);
    expect(box.dataset['skMore']).toBe('true');
  });

  it('says there is no more at the end of the content', () => {
    const box = boxWith({ scrollHeight: 400, clientHeight: 300 });
    box.scrollTop = 100;
    scrolled(box);
    expect(box.dataset['skMore']).toBe('false');
  });

  it('says nothing is cut when the content fits (a short list)', () => {
    const box = boxWith({ scrollHeight: 300, clientHeight: 300 });
    scrolled(box);
    expect(box.dataset['skMore']).toBe('false');
  });

  // A result that arrives on an open page: no scroll, and no watched box changes its size.
  it('says there is more when content arrives without a scroll or a resize', async () => {
    const box = boxWith({ scrollHeight: 400, clientHeight: 300 });
    box.dataset['skMore'] = 'false';
    box.appendChild(document.createElement('section'));
    await waitFor(() => {
      expect(box.dataset['skMore']).toBe('true');
    });
  });

  it('takes the mark off when it goes', () => {
    const box = boxWith({ scrollHeight: 400, clientHeight: 300 });
    scrolled(box);
    cleanup();
    expect(box.dataset['skMore']).toBeUndefined();
  });
});

describe('ScrollBox’s markup', () => {
  it('has its class and the caller’s, as the element asked for, and fills the caller’s ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ScrollBox as="section" className="rows" boxRef={ref} data-testid="box">
        x
      </ScrollBox>,
    );
    const box = screen.getByTestId('box');
    expect(box.tagName).toBe('SECTION');
    expect(box.className).toBe('sk-scroll-box rows');
    expect(ref.current).toBe(box);
    // Without a class of the caller's, only the kit's.
    render(<ScrollBox data-testid="plain">y</ScrollBox>);
    expect(screen.getByTestId('plain').className).toBe('sk-scroll-box');
  });
});

describe('ScrollBox’s description for a screen reader', () => {
  it('describes the box for a screen reader only while more lies below, keeping the caller’s', async () => {
    const box = boxWith({ scrollHeight: 400, clientHeight: 300 });
    expect(box.getAttribute('aria-describedby')).toBeNull();
    scrolled(box);
    await waitFor(() => {
      expect(box.getAttribute('aria-describedby')).not.toBeNull();
    });
    const note = document.getElementById(box.getAttribute('aria-describedby') ?? '');
    expect(note?.textContent).toBe('More below: scroll to read on');
    // At the end the description goes again.
    box.scrollTop = 100;
    scrolled(box);
    await waitFor(() => {
      expect(box.getAttribute('aria-describedby')).toBeNull();
    });
  });

  it('keeps a description of the caller’s beside its own note', async () => {
    render(
      <>
        <p id="mine">About the list</p>
        <ScrollBox data-testid="own" aria-describedby="mine">
          rows
        </ScrollBox>
      </>,
    );
    const box = screen.getByTestId('own');
    for (const [k, v] of [
      ['scrollHeight', 400],
      ['clientHeight', 300],
    ] as const) {
      Object.defineProperty(box, k, { value: v, configurable: true });
    }
    scrolled(box);
    await waitFor(() => {
      expect(box.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
    });
    expect(box.getAttribute('aria-describedby')?.startsWith('mine ')).toBe(true);
  });

  it('marks nothing where there is no ResizeObserver', () => {
    vi.unstubAllGlobals();
    vi.stubGlobal('ResizeObserver', undefined);
    render(<ScrollBox data-testid="box">rows</ScrollBox>);
    expect(screen.getByTestId('box').dataset['skMore']).toBeUndefined();
  });
});
