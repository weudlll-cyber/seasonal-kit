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
  vi.restoreAllMocks();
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

// The sign's strip is the box's bottom border (K170, v0.60.4): the box scrolls when its content is taller
// than the whole inner height with the strip released, so the answer is the same with the strip on and off.
// jsdom has no layout: the box's metrics are set by hand, the strip's height is the custom property.
const metrics = (box: HTMLElement, scrollHeight: number, clientHeight: number): void => {
  for (const [k, v] of Object.entries({ scrollHeight, clientHeight })) {
    Object.defineProperty(box, k, { value: v, configurable: true });
  }
};

const stripOf = (px: number): void => {
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({
    // The box has no least height of its own (src/scrollFloor.ts).
    minHeight: '0px',
    getPropertyValue: () => `${String(px)}px`,
  } as unknown as CSSStyleDeclaration);
};

describe('ScrollBox’s strip', () => {
  it('scrolls while the content is taller than the box, and says so with the strip on', () => {
    const box = boxWith({ scrollHeight: 340, clientHeight: 290 });
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('true');
    stripOf(33);
    // The strip is in: the border takes 33 px of the inside, the content is the same.
    metrics(box, 340, 257);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('true');
  });

  // A box that follows its content (Cases' start card): the strip made it 15 px higher and the content fits the
  // whole inside again; with the strip released it does not overflow, whichever state it is in.
  it('does not scroll where the content fits the inside with the strip released', () => {
    const box = boxWith({ scrollHeight: 270, clientHeight: 255 });
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('true');
    stripOf(22);
    metrics(box, 270, 248);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('false');
    // Off, the answer is the same on every call: no state to flip.
    metrics(box, 270, 270);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('false');
  });
});

// Bingo's held match: the strip came on at 1024 x 600; the window then gave the box room (630, then 663 high,
// +33 = the strip's height). The end is the answer of a fresh load, and no height from before is remembered.
describe('ScrollBox’s strip after the window resizes', () => {
  it('ends as a fresh load does', () => {
    const box = boxWith({ scrollHeight: 340, clientHeight: 290 });
    scrolled(box);
    stripOf(33);
    metrics(box, 340, 257);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('true');
    // 630 and 663: the inside is 33 px higher each time; at 663 it holds the content with the strip released.
    metrics(box, 340, 290);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('true');
    metrics(box, 340, 323);
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('false');
    cleanup();
    const fresh = boxWith({ scrollHeight: 340, clientHeight: 356 });
    scrolled(fresh);
    expect(fresh.dataset['skScrolls']).toBe('false');
  });
});

describe('ScrollBox’s writes while the size observer delivers', () => {
  let deliver: () => void = () => undefined;
  class Catching {
    constructor(callback: () => void) {
      deliver = callback;
    }
    observe(): void {}
    disconnect(): void {}
  }

  it('writes a change it saw there a frame later, not inside the delivery', async () => {
    vi.stubGlobal('ResizeObserver', Catching);
    const box = boxWith({ scrollHeight: 300, clientHeight: 300 });
    scrolled(box);
    expect(box.dataset['skScrolls']).toBe('false');
    metrics(box, 340, 300);
    deliver();
    expect(box.dataset['skScrolls']).toBe('false');
    await waitFor(() => {
      expect(box.dataset['skScrolls']).toBe('true');
    });
  });

  it('writes nothing after the box is let go', async () => {
    vi.stubGlobal('ResizeObserver', Catching);
    const box = boxWith({ scrollHeight: 300, clientHeight: 300 });
    metrics(box, 340, 300);
    deliver();
    cleanup();
    await new Promise((done) => setTimeout(done, 60));
    expect(box.dataset['skScrolls']).toBeUndefined();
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
    // A list may be the box itself.
    render(
      <ScrollBox as="ol" data-testid="ranks">
        <li>1</li>
      </ScrollBox>,
    );
    expect(screen.getByTestId('ranks').tagName).toBe('OL');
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
