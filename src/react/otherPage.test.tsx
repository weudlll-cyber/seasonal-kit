// @vitest-environment jsdom
/**
 * @file   src/react/otherPage.test.tsx
 * @brief  `DockedScreen otherPage`: a page that is not the game screen scrolls as a whole (step B, K371).
 *
 * Responsibility: the screen marks its box `data-sk-page="other"` and its page `sk-other-page` (never `sk-docked-page`), its content's
 *                 box is no kit scroll box, and a `ScrollBox` or a `Panel` inside it is a plain box: no `sk-scroll-box` class, and the
 *                 least rows and the own row's hold are not attached. Without `otherPage` (the game screen) all of it is as it was.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K371).
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DockedScreen } from './DockedScreen.js';
import { Panel } from './Panel.js';
import { ScrollBox } from './ScrollBox.js';
import { useLeastRows } from './useLeastRows.js';

// The watchers have their own tests; here only what the box hands them is read.
vi.mock('./useLeastRows.js', () => ({ useLeastRows: vi.fn(() => () => undefined) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

const root = (): HTMLElement => {
  const el = document.createElement('div');
  el.id = 'root';
  document.body.append(el);
  return el;
};

describe('DockedScreen otherPage', () => {
  it('marks its box and its page as an other page, not as the docked game page', () => {
    const page = root();
    const view = render(
      <DockedScreen withoutChat otherPage markPage>
        x
      </DockedScreen>,
      { container: page },
    );
    expect(screen.getByTestId('docked-screen').getAttribute('data-sk-page')).toBe('other');
    expect(page.classList.contains('sk-other-page')).toBe(true);
    expect(page.classList.contains('sk-docked-page')).toBe(false);
    view.unmount();
    expect(page.classList.contains('sk-other-page')).toBe(false);
  });

  it('has a content box that is no kit scroll box, named as a page', () => {
    render(
      <DockedScreen withoutChat otherPage>
        x
      </DockedScreen>,
    );
    const main = screen.getByRole('group', { name: 'Page' });
    expect(main.className).toBe('sk-docked-main');
  });

  it('is the game screen as before without it: its box is a kit scroll box, named as a game screen, no mark', () => {
    const page = root();
    render(
      <DockedScreen withoutChat markPage>
        x
      </DockedScreen>,
      { container: page },
    );
    expect(screen.getByTestId('docked-screen').hasAttribute('data-sk-page')).toBe(false);
    expect(screen.getByRole('group', { name: 'Game screen' }).className).toBe(
      'sk-docked-main sk-scroll-box',
    );
    expect(page.classList.contains('sk-docked-page')).toBe(true);
    expect(page.classList.contains('sk-other-page')).toBe(false);
  });
});

describe('a box inside an other page', () => {
  it('is a plain box: its own class only, and no least rows asked for', () => {
    render(
      <DockedScreen withoutChat otherPage>
        <ScrollBox className="mine" leastRows={3} data-testid="box" />
      </DockedScreen>,
    );
    expect(screen.getByTestId('box').className).toBe('mine');
    expect(vi.mocked(useLeastRows)).toHaveBeenLastCalledWith(undefined);
  });

  it('is the kit scroll box with its least rows outside an other page', () => {
    render(<ScrollBox className="mine" leastRows={3} data-testid="box" />);
    expect(screen.getByTestId('box').className).toBe('sk-scroll-box mine');
    expect(vi.mocked(useLeastRows)).toHaveBeenLastCalledWith(3);
  });

  it('has no class at all where it has no class of its own', () => {
    render(
      <DockedScreen withoutChat otherPage>
        <ScrollBox data-testid="box" />
      </DockedScreen>,
    );
    expect(screen.getByTestId('box').hasAttribute('class')).toBe(false);
  });

  it('makes a panel’s body a plain box, whatever it is given', () => {
    const { container } = render(
      <DockedScreen withoutChat otherPage>
        <Panel title="Standings" level={2} leastRows={3}>
          rows
        </Panel>
      </DockedScreen>,
    );
    expect(container.querySelector('.sk-panel-body')?.className).toBe('sk-panel-body');
    expect(container.querySelectorAll('.sk-scroll-box')).toHaveLength(0);
  });
});
