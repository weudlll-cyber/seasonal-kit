// @vitest-environment jsdom
/**
 * @file   src/react/confirmMarks.test.tsx
 * @brief  The confirmation's one-line form for a bar and the game's own marks on it (K355, K356).
 *
 * Responsibility: `inline` gives the question form the class the one-line CSS reads and the full question as a tooltip
 *                 where it is a string, and keeps both for the second question of `after`; `data-testid`, `title` and
 *                 `className` stand on the button before the question and on the form after it, the class behind the
 *                 kit's; without them nothing is added.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K355, K356); the wishes of seasonal-cases (an inline confirmation in its bar).
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ConfirmButton } from './Confirm.js';

afterEach(cleanup);

const form = (): HTMLElement =>
  document.querySelector<HTMLElement>('form.sk-confirm') as HTMLElement;

describe('the one-line confirmation (K355)', () => {
  it('marks the form inline and gives the whole question as its tooltip', () => {
    render(
      <ConfirmButton
        label="Leave"
        question="Leave the match and give up your place?"
        confirmLabel="Leave"
        inline
        action={() => Promise.resolve()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(form().className).toBe('sk-confirm sk-confirm--inline');
    expect(document.querySelector('.sk-confirm-question')?.getAttribute('title')).toBe(
      'Leave the match and give up your place?',
    );
  });

  it('is the ordinary form without it, and keeps the one line for the second question', async () => {
    const view = render(
      <ConfirmButton
        label="Go"
        question="First?"
        confirmLabel="Yes"
        action={() => Promise.resolve()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(form().className).toBe('sk-confirm');
    expect(document.querySelector('.sk-confirm-question')?.hasAttribute('title')).toBe(false);
    view.unmount();
    render(
      <ConfirmButton
        label="Go"
        question="First?"
        confirmLabel="Yes"
        inline
        after={{ question: 'Second?', confirmLabel: 'Sure', action: () => Promise.resolve() }}
        action={() => Promise.resolve()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
    expect(await screen.findByText('Second?')).toBeTruthy();
    expect(form().className).toBe('sk-confirm sk-confirm--inline');
  });
});

describe('the game’s own marks on the confirmation (K356)', () => {
  it('stand on the button and then on the form, the class after the kit’s', async () => {
    render(
      <ConfirmButton
        label="Delete"
        question="Delete it?"
        confirmLabel="Delete"
        danger
        data-testid="delete"
        title="Delete the round"
        className="game-delete"
        after={{ question: 'Really?', confirmLabel: 'Yes', action: () => Promise.resolve() }}
        action={() => Promise.resolve()}
      />,
    );
    const button = screen.getByTestId('delete');
    expect(button.className).toBe('sk-btn sk-btn--danger game-delete');
    expect(button.getAttribute('title')).toBe('Delete the round');
    fireEvent.click(button);
    expect(form().getAttribute('data-testid')).toBe('delete');
    expect(form().getAttribute('title')).toBe('Delete the round');
    expect(form().className).toBe('sk-confirm game-delete');
    // The second question is in the same place and keeps them.
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Really?')).toBeTruthy();
    expect(form().getAttribute('data-testid')).toBe('delete');
    expect(form().className).toBe('sk-confirm game-delete');
  });

  it('add nothing where none are given', () => {
    render(
      <ConfirmButton
        label="Go"
        question="Sure?"
        confirmLabel="Yes"
        action={() => Promise.resolve()}
      />,
    );
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button.className).toBe('sk-btn');
    expect(button.hasAttribute('data-testid')).toBe(false);
    expect(button.hasAttribute('title')).toBe(false);
  });
});
