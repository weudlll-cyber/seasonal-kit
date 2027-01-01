// @vitest-environment jsdom
/**
 * @file   src/react/messages.test.tsx
 * @brief  `FieldMessage`, `ActionMessage` and `Banner`: one look, the right role, the words the caller gives (K263).
 *
 * Responsibility: a field message is announced and is what its input names in `aria-describedby`; an action
 *                 message is an alert for an error and a status for done and info; a banner is an alert for
 *                 an error and a status for the others, carries its tone class, reads out "Warning: " and
 *                 "Error: " first, runs its one action (busy, its refusal under it) and its close button
 *                 only where the caller gives them.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K263).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../apiClient.js';
import { Banner } from './Banner.js';
import { ActionMessage, FieldMessage } from './Messages.js';

afterEach(cleanup);

describe('FieldMessage', () => {
  it('is announced and is what the input is described by', () => {
    render(
      <>
        <input aria-label="Name" aria-describedby="name-problem" />
        <FieldMessage id="name-problem">Use at least 3 letters.</FieldMessage>
      </>,
    );
    const message = screen.getByRole('alert');
    expect(message.id).toBe('name-problem');
    expect(message.textContent).toBe('Use at least 3 letters.');
    expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe(message.id);
    expect(message.className).toContain('sk-message--error');
  });

  it('is not announced with announce={false}, and the input is still described by it (K349)', () => {
    render(
      <>
        <input aria-label="Name" aria-describedby="name-problem" />
        <FieldMessage id="name-problem" announce={false}>
          Use at least 3 letters.
        </FieldMessage>
      </>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    const message = document.getElementById('name-problem');
    expect(message?.hasAttribute('role')).toBe(false);
    expect(message?.textContent).toBe('Use at least 3 letters.');
    expect(screen.getByLabelText('Name').getAttribute('aria-describedby')).toBe('name-problem');
  });
});

describe('the game’s own marks (K350)', () => {
  it('puts a test id and a title on the element and a class after the kit’s, on each message', () => {
    const own = { 'data-testid': 'mine', title: 'Hint', className: 'game-line' };
    const view = render(
      <FieldMessage id="a" {...own}>
        Field
      </FieldMessage>,
    );
    const check = (tone: string): void => {
      const el = screen.getByTestId('mine');
      expect(el.getAttribute('title')).toBe('Hint');
      expect(el.className).toBe(`${tone} game-line`);
    };
    check('sk-message sk-message--error');
    view.rerender(
      <ActionMessage tone="done" {...own}>
        Saved
      </ActionMessage>,
    );
    check('sk-message sk-message--done');
    view.rerender(
      <Banner tone="info" {...own}>
        News
      </Banner>,
    );
    check('sk-banner sk-banner--info');
  });
});

describe('ActionMessage', () => {
  it('is an alert for an error and a status for done and info', () => {
    render(
      <>
        <ActionMessage tone="error">Not saved</ActionMessage>
        <ActionMessage tone="done">Saved</ActionMessage>
        <ActionMessage tone="info">Saving takes a moment</ActionMessage>
      </>,
    );
    expect(screen.getByRole('alert').textContent).toBe('Not saved');
    expect(screen.getAllByRole('status').map((m) => m.textContent)).toEqual([
      'Saved',
      'Saving takes a moment',
    ]);
  });
});

describe('Banner', () => {
  it('has the role and the lead word of its tone', () => {
    const { rerender } = render(<Banner tone="info">A new version is ready.</Banner>);
    expect(screen.getByRole('status').textContent).toBe('A new version is ready.');
    rerender(<Banner tone="warning">Two-factor sign-in is off.</Banner>);
    expect(screen.getByRole('status').textContent).toBe('Warning: Two-factor sign-in is off.');
    rerender(<Banner tone="error">This part could not be loaded.</Banner>);
    expect(screen.getByRole('alert').textContent).toBe('Error: This part could not be loaded.');
    expect(screen.getByRole('alert').className).toContain('sk-banner--error');
  });

  it('has no live role where it is static, and takes the project’s class after the kit’s (K339)', () => {
    const { container } = render(
      <Banner tone="error" announce={false} className="my-place">
        Your plan has ended.
      </Banner>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const banner = container.querySelector('[data-sk-block="banner"]');
    expect(banner?.getAttribute('role')).toBeNull();
    expect(banner?.className).toBe('sk-banner sk-banner--error my-place');
    expect(banner?.textContent).toBe('Error: Your plan has ended.');
  });

  it('shows a button and a close button only where the caller gives them', () => {
    const { rerender } = render(<Banner tone="info">Hello.</Banner>);
    expect(screen.queryByRole('button')).toBeNull();
    const run = vi.fn();
    const onClose = vi.fn();
    rerender(
      <Banner tone="info" action={{ label: 'Reload', run }} onClose={onClose}>
        Hello.
      </Banner>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(run).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the refusal of its action under the button', async () => {
    const run = (): Promise<never> => Promise.reject(new ApiError(0, 'NO_ANSWER'));
    render(
      <Banner tone="error" action={{ label: 'Try again', run }}>
        Nothing came.
      </Banner>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('the server did not answer')).toBeTruthy();
  });
});
