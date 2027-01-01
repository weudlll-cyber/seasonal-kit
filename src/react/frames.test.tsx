// @vitest-environment jsdom
/**
 * @file   src/react/frames.test.tsx
 * @brief  The start card: its slots in place, the season, the countdown, the fit, and the docked chat
 *         staying while the card is replaced by the next page.
 *
 * Responsibility: the start card names its heading, tints by season or not at all, shows the
 *                 icon only with a season, the special and facts only when given, and counts
 *                 down in whole seconds never below 0 as a timer not read out, and listens for web
 *                 fonts (v0.16.0; always since v0.67.0). In a docked screen the chat stays the same element from the
 *                 start card to the next page (the result frame went in step B, K371). Mini Games'
 *                 intro.test.tsx (apps/web/src/round at 866df03) for the rules the card keeps; the content checks stay there.
 * Depends on:     vitest, jsdom, @testing-library/react
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DockedScreen } from './DockedScreen.js';
import { StartCard } from './StartCard.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the start card', () => {
  it('names its heading, tints by season and counts down as a quiet timer', () => {
    render(
      <StartCard
        season="winter"
        title="Winter"
        icon={<svg data-testid="icon" />}
        badge={<span>Halving round</span>}
        special={<p>Every guess counts twice.</p>}
        facts={['Shared number between 1 and 100', 'Cooldown 3 s between guesses']}
        opensIn={4.2}
        signature="r1"
      />,
    );
    const card = screen.getByTestId('start-card');
    expect(card.dataset['skSeason']).toBe('winter');
    expect(screen.getByRole('region', { name: 'Winter' })).toBe(card);
    expect(screen.getByTestId('icon').parentElement?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Halving round')).not.toBeNull();
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Shared number between 1 and 100',
      'Cooldown 3 s between guesses',
    ]);
    const count = screen.getByTestId('countdown');
    expect(count.getAttribute('role')).toBe('timer');
    expect(count.getAttribute('aria-live')).toBe('off');
    expect(count.textContent).toBe('Opens in 5 s');
    expect(card.dataset['skFitScale']).toBe('1.5');
  });

  it('shows a seasonless game without tint, icon, special or facts, never below 0 s', () => {
    render(
      <StartCard
        season={null}
        title="Seasonal Bingo Royale"
        icon={<svg data-testid="icon" />}
        opensIn={-3}
        signature="r2"
      />,
    );
    const card = screen.getByTestId('start-card');
    expect(card.hasAttribute('data-sk-season')).toBe(false);
    expect(screen.queryByTestId('icon')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
    expect(card.querySelector('.sk-start-special')).toBeNull();
    expect(screen.getByTestId('countdown').textContent).toBe('Opens in 0 s');
  });
});

describe('the start card without a countdown (v0.22.0)', () => {
  it('has no countdown at all without opensIn, and still has the rest (v0.22.0)', () => {
    render(<StartCard season={null} title="Seasonal Cases" facts={['12 cases']} signature="r3" />);
    expect(screen.queryByTestId('countdown')).toBeNull();
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.getByTestId('start-card').textContent).not.toMatch(/Opens in/);
    expect(screen.getByText('12 cases')).toBeTruthy();
  });

  it('keeps the countdown for a round that opens at 0 s: 0 is a time, not "none"', () => {
    render(<StartCard season={null} title="T" opensIn={0} signature="r4" />);
    expect(screen.getByTestId('countdown').textContent).toBe('Opens in 0 s');
  });
});

describe('the start card fitting', () => {
  it('fits again after web fonts load, once and not again on a new render (always since v0.67.0)', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const fonts = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      ready: new Promise(() => {}),
    };
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    const base = { season: 'spring', title: 'Spring', opensIn: 3 } as const;
    const { rerender, unmount } = render(<StartCard {...base} signature="a" />);
    expect(fonts.addEventListener).toHaveBeenCalledTimes(1);
    rerender(<StartCard {...base} signature="a" />);
    expect(fonts.addEventListener).toHaveBeenCalledTimes(1);
    unmount();
    Reflect.deleteProperty(document, 'fonts');
  });
});

describe('the start card in the docked screen', () => {
  it('keeps the same chat from the start card to the next page', () => {
    vi.stubGlobal('innerWidth', 1280);
    vi.stubGlobal('innerHeight', 720);
    const dock = (children: React.ReactNode) => (
      <DockedScreen chat={<p>chat</p>} bar="line" callId={null}>
        {children}
      </DockedScreen>
    );
    const { rerender } = render(
      dock(<StartCard season="spring" title="Spring" opensIn={3} signature="a" />),
    );
    const chat = screen.getByTestId('chat-dock');
    rerender(dock(<p data-testid="next">Done</p>));
    expect(screen.getByTestId('chat-dock')).toBe(chat);
    expect(screen.getByTestId('next')).not.toBeNull();
  });
});
