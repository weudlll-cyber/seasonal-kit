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

const watched = { observe: 0, disconnect: 0 };

beforeEach(() => {
  Object.assign(watched, { observe: 0, disconnect: 0 });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {
        watched.observe += 1;
      }
      disconnect(): void {
        watched.disconnect += 1;
      }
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
    // The watcher is on the element (it looks at it with an observer) and, taken off, leaves it as it was.
    expect(watched.observe).toBeGreaterThan(0);
    expect(watched.disconnect).toBe(0);
    rerender(<Screen rows={undefined} />);
    expect(watched.disconnect).toBeGreaterThan(0);
    const stopped = watched.disconnect;
    unmount();
    expect(watched.disconnect).toBe(stopped);
    expect(box.style.minHeight).toBe('');
  });
});

describe('ScrollBox', () => {
  it('has the class, its own class and the caller’s ref in either form', () => {
    const object = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <ScrollBox as="section" className="mine" leastRows={3} boxRef={object} />,
    );
    const box = container.firstElementChild as HTMLElement;
    expect(box.tagName).toBe('SECTION');
    expect(box.className).toBe('sk-scroll-box mine');
    expect(object.current).toBe(box);
    const seen: Array<HTMLDivElement | null> = [];
    rerender(<ScrollBox boxRef={(el) => void seen.push(el)} />);
    expect(container.firstElementChild?.className).toBe('sk-scroll-box');
    expect(seen.at(-1)).toBe(container.firstElementChild);
  });
});
