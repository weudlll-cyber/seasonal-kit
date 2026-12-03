// @vitest-environment jsdom
/**
 * @file   src/react/testRound.test.tsx
 * @brief  The test round's badge, its "Coming soon" notice and the host's switch (v0.50.0, K139).
 *
 * Responsibility: the badge says TEST and, for a reader who cannot see it, that the round does not
 *                 count; the notice has the game's heading and words or the default ones and is a
 *                 named region; the switch is off by the game's value, says its state, names its
 *                 help, flips with a click and calls `onChange` with the new value, and does
 *                 nothing disabled.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TestBadge, TestersOnlyNotice, TestRoundSwitch } from './TestRound.js';

afterEach(cleanup);

describe('TestBadge', () => {
  it('shows TEST and says the round does not count', () => {
    render(<TestBadge />);
    const badge = screen.getByTestId('test-badge');
    expect(badge.textContent).toBe('TEST round: it does not count');
    expect(badge.firstChild?.textContent).toBe('TEST');
    expect(badge.className).toBe('sk-test-badge');
  });
});

describe('TestersOnlyNotice', () => {
  it('says "Coming soon" and that the game is being tested, as a named region', () => {
    render(<TestersOnlyNotice />);
    const region = screen.getByRole('region', { name: 'Coming soon' });
    expect(region.textContent).toContain('is being tested');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Coming soon');
  });

  it('takes the game’s own words', () => {
    render(<TestersOnlyNotice title="Bald da">Wir testen noch.</TestersOnlyNotice>);
    expect(screen.getByRole('region', { name: 'Bald da' }).textContent).toContain(
      'Wir testen noch.',
    );
  });
});

describe('TestRoundSwitch', () => {
  it('is a switch that says its state and its help, and calls back with the new value', () => {
    const onChange = vi.fn();
    const view = render(<TestRoundSwitch checked={false} onChange={onChange} />);
    const button = screen.getByRole('switch', { name: 'Test round: off' });
    expect(button.getAttribute('aria-checked')).toBe('false');
    const help = document.getElementById(button.getAttribute('aria-describedby') ?? '');
    expect(help?.textContent).toContain('never counts');
    fireEvent.click(button);
    expect(onChange).toHaveBeenLastCalledWith(true);
    view.rerender(<TestRoundSwitch checked onChange={onChange} label="Probelauf" />);
    fireEvent.click(screen.getByRole('switch', { name: 'Probelauf: on' }));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it('does nothing while disabled', () => {
    const onChange = vi.fn();
    render(<TestRoundSwitch checked={false} onChange={onChange} disabled />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).not.toHaveBeenCalled();
  });
});
