// @vitest-environment jsdom
/**
 * @file   src/react/headerGrow.test.tsx
 * @brief  The app header grows with the page's fit as far as it keeps one row, and its fold is
 *         decided at scale 1 (v0.60.1, K168).
 *
 * Responsibility: `useHeaderFold`'s growth step: the header never keeps a scale of its own (the
 *                 stylesheet gives it, so it follows every scale the fit tries, v0.64.4), only the
 *                 limit where a second row would start (`--sk-bar-cap`), the ceiling as the upper
 *                 end of that search, nothing on a folded header, and a new measure on
 *                 `sk-fit-page`. jsdom has no layout: the stub puts the theme toggle on a second row
 *                 above a scale the test names. The fold's own tests are ./headerFold.test.tsx, the
 *                 rule that reads the cap ../../tests/fit-guarantee-css.test.ts.
 * Source:         written for the kit.
 */
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FIT_PAGE_EVENT } from '../fitPage.js';
import { AppHeader, type AppHeaderProps } from './AppHeader.js';

// Above this scale the stubbed layout needs a second row; `secondRow` forces one at any scale.
let wrapsAbove = Infinity;
let secondRow = false;

beforeEach(() => {
  wrapsAbove = Infinity;
  secondRow = false;
  document.documentElement.style.setProperty('--sk-fit-ceiling', '1.5');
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
// What the header itself carries: its scale (none, the stylesheet's) and its limit.
const own = (): [string, string] => [
  header().style.getPropertyValue('--sk-bar-scale'),
  header().style.getPropertyValue('--sk-bar-cap'),
];

describe('the header grows with the page fit, and the fold does not', () => {
  it('keeps no scale and no limit where one row stays up to the ceiling', () => {
    render(<AppHeader {...props} />);
    expect([header().dataset['skFolded'], own()]).toEqual(['false', ['', '']]);
  });

  it('asks no more than the ceiling', () => {
    wrapsAbove = 1.5;
    render(<AppHeader {...props} />);
    expect(own()).toEqual(['', '']);
  });

  it('limits the growth to what keeps one row, and does not fold for it', () => {
    wrapsAbove = 1.25;
    render(<AppHeader {...props} />);
    const [scale, cap] = own();
    expect([header().dataset['skFolded'], scale]).toEqual(['false', '']);
    expect(Number(cap)).toBeGreaterThan(1.2);
    expect(Number(cap)).toBeLessThanOrEqual(1.25);
  });

  it('folds when one row does not fit at 1, and then carries neither', () => {
    secondRow = true;
    render(<AppHeader {...props} />);
    expect([header().dataset['skFolded'], own()]).toEqual(['true', ['', '']]);
  });

  it('does not grow where no stylesheet gives a ceiling', () => {
    document.documentElement.removeAttribute('style');
    wrapsAbove = 1.25;
    render(<AppHeader {...props} />);
    expect(own()).toEqual(['', '']);
  });

  it('measures again when the page fit settles, and drops a limit that no longer holds', () => {
    wrapsAbove = 1.25;
    render(<AppHeader {...props} />);
    expect(own()[1]).not.toBe('');
    wrapsAbove = Infinity;
    document.documentElement.dataset['skFitPage'] = '1.3';
    act(() => {
      document.dispatchEvent(new Event(FIT_PAGE_EVENT));
    });
    delete document.documentElement.dataset['skFitPage'];
    expect(own()).toEqual(['', '']);
  });
});
