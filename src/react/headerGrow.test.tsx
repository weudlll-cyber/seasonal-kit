// @vitest-environment jsdom
/**
 * @file   src/react/headerGrow.test.tsx
 * @brief  The app header grows with the page's fit, as far as it keeps one row, and its fold is
 *         decided at scale 1 (v0.60.1, K168).
 *
 * Responsibility: `useHeaderFold`'s growth step (`--sk-bar-scale` set on the header): the asked scale
 *                 from the page's fit or a fitted root's, the ceiling, the stop where a second row
 *                 would start, no scale on a folded header, and a new measure on `sk-fit-page`.
 *                 jsdom has no layout: the stub puts the theme toggle on a second row above a scale
 *                 the test names. The fold's own tests are ./headerFold.test.tsx.
 * Source:         written for the kit.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppHeader, type AppHeaderProps } from './AppHeader.js';

// Above this scale the stubbed layout needs a second row; below `secondRow` forces one at any scale.
let wrapsAbove = Infinity;
let secondRow = false;

beforeEach(() => {
  wrapsAbove = Infinity;
  secondRow = false;
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const scale = parseFloat(
      this.closest<HTMLElement>('.sk-header')?.style.getPropertyValue('--sk-bar-scale') || '1',
    );
    const low = (secondRow || scale > wrapsAbove) && this.classList.contains('sk-theme-toggle');
    return new DOMRect(0, low ? 50 : 0, 40, 40);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute('style');
});

const props: AppHeaderProps = {
  websiteMode: true,
  brand: { href: '#/', emblem: <span />, name: 'Seasonal Bingo Royale' },
  links: [{ href: '#/', label: 'Play', active: true }],
  account: { name: 'Walter', role: 'website admin', href: '#/account', onSignOut: vi.fn() },
  signIn: { href: '#/sign-in' },
  closeKey: 'lobby',
};

const header = (): HTMLElement => screen.getByTestId('app-header');
const scaleOf = (): string => header().style.getPropertyValue('--sk-bar-scale');
const page = (fit: string): void => {
  document.documentElement.style.setProperty('--sk-fit-page', fit);
  document.documentElement.style.setProperty('--sk-fit-ceiling', '1.5');
};

describe('the header grows with the page fit, and the fold does not', () => {
  it('takes the page fit where one row stays', () => {
    page('1.4');
    render(<AppHeader {...props} />);
    expect([header().dataset['skFolded'], scaleOf()]).toEqual(['false', '1.4']);
  });

  it('stops at the ceiling', () => {
    page('2.5');
    render(<AppHeader {...props} />);
    expect(scaleOf()).toBe('1.5');
  });

  it('stays at 1 where no stylesheet or fit says otherwise', () => {
    render(<AppHeader {...props} />);
    expect(scaleOf()).toBe('1');
  });

  it('grows only as far as one row stays, and does not fold for it', () => {
    page('1.4');
    wrapsAbove = 1.25;
    render(<AppHeader {...props} />);
    expect(header().dataset['skFolded']).toBe('false');
    expect(Number(scaleOf())).toBeGreaterThan(1.1);
    expect(Number(scaleOf())).toBeLessThanOrEqual(1.25);
  });

  it('folds when one row does not fit at 1, and then sets no scale', () => {
    page('1.4');
    secondRow = true;
    render(<AppHeader {...props} />);
    expect([header().dataset['skFolded'], scaleOf()]).toEqual(['true', '']);
  });

  it('takes the fit of the fitted root around it before the page', () => {
    page('1.4');
    render(
      <div data-sk-fit-scale="" style={{ '--fit': '1.2' } as object}>
        <AppHeader {...props} />
      </div>,
    );
    expect(scaleOf()).toBe('1.2');
  });

  it('measures again when the page fit changes', () => {
    page('1.1');
    render(<AppHeader {...props} />);
    expect(scaleOf()).toBe('1.1');
    page('1.3');
    act(() => {
      document.dispatchEvent(new Event('sk-fit-page'));
    });
    expect(scaleOf()).toBe('1.3');
  });
});
