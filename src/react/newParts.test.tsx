// @vitest-environment jsdom
/**
 * @file   src/react/newParts.test.tsx
 * @brief  `ScrollBox` and `useLeastRows` attach their watcher and take it off (prototype "simple fit").
 *
 * Responsibility: `useLeastRows` acts on the element it is put on and leaves it as it was when it goes;
 *                 `ScrollBox` carries the class the stylesheet scrolls, the caller's ref in both forms and its
 *                 class, and writes the rows it keeps in sight.
 * Depends on:     vitest, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import { createRef, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScrollBox } from './ScrollBox.js';
import { useLeastRows } from './useLeastRows.js';

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Screen(p: { rows: number | undefined }): ReactElement {
  const least = useLeastRows<HTMLDivElement>(p.rows);
  return <div ref={least} className="sk-scroll-box" />;
}

describe('useLeastRows', () => {
  it('attaches to its element and lets go of it', () => {
    const { container, rerender, unmount } = render(<Screen rows={2} />);
    const box = container.firstElementChild as HTMLElement;
    rerender(<Screen rows={undefined} />);
    unmount();
    expect(box.style.minHeight).toBe('');
  });
});

describe('ScrollBox', () => {
  it('has the class, its own class, the rows it keeps and the caller’s ref in either form', () => {
    const object = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <ScrollBox as="section" className="mine" leastRows={3} boxRef={object} />,
    );
    const box = container.firstElementChild as HTMLElement;
    expect(box.tagName).toBe('SECTION');
    expect(box.className).toBe('sk-scroll-box mine');
    expect(box.getAttribute('data-sk-least-rows')).toBe('3');
    expect(object.current).toBe(box);
    const seen: Array<HTMLDivElement | null> = [];
    rerender(<ScrollBox boxRef={(el) => void seen.push(el)} />);
    expect(container.firstElementChild?.className).toBe('sk-scroll-box');
    expect(seen.at(-1)).toBe(container.firstElementChild);
  });
});
