// @vitest-environment jsdom
/**
 * @file   src/react/dockedPage.test.tsx
 * @brief  `DockedScreen markPage`: the screen marks its own page `sk-docked-page` (K325).
 *
 * Responsibility: with `markPage` `#root` (or the nearest ancestor a selector names) has `sk-docked-page` while the screen is mounted and not after it; a root a game
 *                 already marked keeps the class when the screen unmounts (only the one who added it takes it off); without
 *                 `markPage` (the default) nothing is added; `markPage` turned off takes the class away; with no `#root`
 *                 on the page nothing happens.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K325).
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DockedScreen } from './DockedScreen.js';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

const root = (): HTMLElement => {
  const el = document.createElement('div');
  el.id = 'root';
  document.body.append(el);
  return el;
};

describe('DockedScreen markPage', () => {
  it('marks #root while mounted and takes the mark off after', () => {
    const page = root();
    const view = render(
      <DockedScreen withoutChat markPage>
        x
      </DockedScreen>,
      { container: page },
    );
    expect(page.classList.contains('sk-docked-page')).toBe(true);
    view.unmount();
    expect(page.classList.contains('sk-docked-page')).toBe(false);
  });

  it('leaves a root the game marked marked', () => {
    const page = root();
    page.classList.add('sk-docked-page');
    const view = render(
      <DockedScreen withoutChat markPage>
        x
      </DockedScreen>,
      { container: page },
    );
    view.unmount();
    expect(page.classList.contains('sk-docked-page')).toBe(true);
  });

  it('marks the nearest ancestor a selector names, where the page root is not #root', () => {
    const shell = document.createElement('div');
    shell.className = 'shell';
    const host = root();
    host.append(shell);
    const view = render(
      <DockedScreen withoutChat markPage=".shell">
        x
      </DockedScreen>,
      { container: shell },
    );
    expect([shell, host].map((el) => el.classList.contains('sk-docked-page'))).toEqual([
      true,
      false,
    ]);
    view.unmount();
    expect(shell.classList.contains('sk-docked-page')).toBe(false);
  });
});

describe('DockedScreen markPage, left alone', () => {
  it('adds nothing by default', () => {
    const page = root();
    render(<DockedScreen withoutChat>x</DockedScreen>, { container: page });
    expect(page.classList.contains('sk-docked-page')).toBe(false);
  });

  it('takes the mark off when markPage is turned off, and does nothing with no #root', () => {
    const page = root();
    const view = render(
      <DockedScreen withoutChat markPage>
        x
      </DockedScreen>,
      { container: page },
    );
    view.rerender(<DockedScreen withoutChat>x</DockedScreen>);
    expect(page.classList.contains('sk-docked-page')).toBe(false);
    cleanup();
    page.remove();
    expect(() =>
      render(
        <DockedScreen withoutChat markPage>
          x
        </DockedScreen>,
      ),
    ).not.toThrow();
  });
});
