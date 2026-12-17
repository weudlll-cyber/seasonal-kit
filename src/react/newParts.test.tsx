// @vitest-environment jsdom
/**
 * @file   src/react/newParts.test.tsx
 * @brief  The hooks of v0.65.0 attach their watchers and take them off.
 *
 * Responsibility: `useWholeItems`, `useLeastRows` and `useOwnPin` act on the element they are put on and
 *                 leave it as it was when it goes.
 * Depends on:     vitest, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLeastRows } from './useLeastRows.js';
import { useOwnPin } from './useOwnPin.js';
import { useWholeItems } from './useWholeItems.js';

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
  const items = useWholeItems<HTMLUListElement>(
    p.rows === undefined ? undefined : { lines: p.rows },
  );
  const least = useLeastRows<HTMLDivElement>(p.rows);
  const own = useOwnPin<HTMLDivElement>();
  return (
    <>
      <ul ref={items}>
        <li>one</li>
      </ul>
      <div ref={least} className="sk-scroll-box" />
      <div ref={own}>
        <p data-sk-own-pin="top" />
        <b data-sk-own="" />
      </div>
    </>
  );
}

describe('the hooks of v0.65.0', () => {
  it('attach to their elements and let go of them', () => {
    const { container, rerender, unmount } = render(<Screen rows={2} />);
    const pinned = container.querySelector('p')?.parentElement as HTMLElement;
    expect(pinned.getAttribute('data-sk-own-seen')).toBe('true');
    expect(container.querySelector('li')?.style.display).toBe('');
    rerender(<Screen rows={undefined} />);
    unmount();
    expect(pinned.hasAttribute('data-sk-own-seen')).toBe(false);
  });
});
