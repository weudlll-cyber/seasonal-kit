// @vitest-environment jsdom
/**
 * @file   src/react/confirm.test.tsx
 * @brief  `ConfirmButton` and `useConfirm`: the question in the page, nothing sent unless confirmed (K263).
 *
 * Responsibility: pressing shows the question in the button's place with focus on the confirm button;
 *                 "Keep" and Escape go back, send nothing and return the focus; confirm runs the action
 *                 once (busy blocks a second run), a refusal shows its sentence and keeps the question
 *                 open, a success closes it and calls `onDone`; a typed confirmation stays locked until
 *                 exactly the text is typed; `useConfirm` leaves a select at its old value until the
 *                 change is confirmed and puts the focus back.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K263).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../apiClient.js';
import { ConfirmButton } from './Confirm.js';
import { useConfirm } from './Confirm.js';

afterEach(cleanup);

const open = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
};
const confirmButton = (): HTMLButtonElement =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Yes, delete' });

function Sample(p: {
  readonly action: () => Promise<unknown>;
  readonly onDone?: () => void;
  readonly typed?: string;
}): ReactElement {
  return (
    <ConfirmButton
      label="Delete"
      question="Delete this poll and its votes for good?"
      confirmLabel="Yes, delete"
      danger
      {...p}
    />
  );
}

describe('ConfirmButton', () => {
  it('shows the question in the button’s place and moves the focus to the confirm button', () => {
    render(<Sample action={() => Promise.resolve()} />);
    open();
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(screen.getByRole('group', { name: /Delete this poll/ })).toBeTruthy();
    expect(document.activeElement).toBe(confirmButton());
    expect(confirmButton().className).toContain('sk-btn--danger');
  });

  it('sends nothing on Keep or Escape, and puts the focus back on the button', () => {
    const action = vi.fn(() => Promise.resolve());
    render(<Sample action={action} />);
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete' }));
    open();
    fireEvent.keyDown(confirmButton(), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Delete' })).toBe(document.activeElement);
    expect(action).not.toHaveBeenCalled();
  });

  it('runs the action once while it is busy, then closes and tells the caller', async () => {
    let done: () => void = () => undefined;
    const action = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    const onDone = vi.fn();
    render(<Sample action={action} onDone={onDone} />);
    open();
    fireEvent.click(confirmButton());
    fireEvent.click(confirmButton());
    expect(action).toHaveBeenCalledTimes(1);
    expect(confirmButton().disabled).toBe(true);
    expect(confirmButton().getAttribute('aria-busy')).toBe('true');
    // Neither Keep nor Escape leaves a running action.
    fireEvent.keyDown(confirmButton(), { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveProperty('disabled', true);
    await act(async () => {
      done();
      await Promise.resolve();
    });
    expect(screen.getByRole('button', { name: 'Delete' })).toBe(document.activeElement);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows the sentence of a refusal and keeps the question open', async () => {
    const action = () =>
      Promise.reject(new ApiError(409, 'BUSY', null, { error: 'the poll is live' }));
    render(<Sample action={action} />);
    open();
    fireEvent.click(confirmButton());
    expect((await screen.findByRole('alert')).textContent).toBe('the poll is live');
    expect(confirmButton().disabled).toBe(false);
  });
});

describe('keepLabel (K333)', () => {
  it('names the button that goes back as the caller says, and still sends nothing and returns the focus', () => {
    const action = vi.fn(() => Promise.resolve());
    render(
      <ConfirmButton
        label="Leave"
        question="Leave the match?"
        confirmLabel="Leave"
        keepLabel="Keep playing"
        action={action}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Keep playing' }));
    expect(action).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Leave' }));
  });

  it('reaches useConfirm too, and "Keep" stays where none is given', () => {
    function Ask(): ReactElement {
      const { element, ask } = useConfirm();
      return (
        <div>
          <button
            type="button"
            onClick={() => {
              ask({
                question: 'Stop?',
                confirmLabel: 'Stop',
                keepLabel: 'No',
                action: () => Promise.resolve(),
              });
            }}
          >
            Open
          </button>
          {element}
        </div>
      );
    }
    render(<Ask />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('button', { name: 'No' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Keep' })).toBeNull();
  });
});

describe('ConfirmButton typed', () => {
  it('keeps a typed confirmation locked until exactly the text is typed', () => {
    const action = vi.fn(() => Promise.resolve());
    render(<Sample action={action} typed="Anna" />);
    open();
    const field = screen.getByRole<HTMLInputElement>('textbox');
    // A locked button takes no focus, so it goes to the field.
    expect(document.activeElement).toBe(field);
    expect(confirmButton().disabled).toBe(true);
    for (const wrong of ['', 'Ann', 'anna', 'Anna ']) {
      fireEvent.change(field, { target: { value: wrong } });
      expect(confirmButton().disabled, wrong).toBe(true);
    }
    fireEvent.submit(field.closest('form') as HTMLFormElement);
    expect(action).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: 'Anna' } });
    expect(confirmButton().disabled).toBe(false);
    fireEvent.click(confirmButton());
    expect(action).toHaveBeenCalledTimes(1);
  });
});

// A role select that changes only once the change is confirmed.
function RoleSelect(p: { readonly save: (role: string) => Promise<unknown> }): ReactElement {
  const [role, setRole] = useState('player');
  const { element, ask } = useConfirm();
  return (
    <div>
      <select
        aria-label="Role"
        value={role}
        onChange={(e) => {
          const next = e.target.value;
          ask({
            question: `Make this account a ${next}?`,
            confirmLabel: 'Change role',
            action: () =>
              p.save(next).then(() => {
                setRole(next);
              }),
          });
        }}
      >
        <option value="player">player</option>
        <option value="host">host</option>
      </select>
      {element}
    </div>
  );
}

describe('useConfirm', () => {
  it('leaves the control at its old value until the change is confirmed', async () => {
    const save = vi.fn(() => Promise.resolve());
    render(<RoleSelect save={save} />);
    const select = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Role' });
    select.focus();
    fireEvent.change(select, { target: { value: 'host' } });
    expect(select.value).toBe('player');
    expect(screen.getByText('Make this account a host?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
    expect(save).not.toHaveBeenCalled();
    expect(select.value).toBe('player');
    expect(document.activeElement).toBe(select);
    fireEvent.change(select, { target: { value: 'host' } });
    fireEvent.click(screen.getByRole('button', { name: 'Change role' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(save).toHaveBeenCalledWith('host');
    expect(select.value).toBe('host');
    expect(screen.queryByRole('group')).toBeNull();
  });
});
