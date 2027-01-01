// @vitest-environment jsdom
/**
 * @file   src/react/confirmInput.test.tsx
 * @brief  A confirmation that asks for a field and one that asks a second question (K341).
 *
 * Responsibility: the `input` field locks the confirm button until it has `minLength` characters, gives the action
 *                 what was typed (trimmed, a password as typed) and is a password field where it says so; `after` asks
 *                 a second question in the same place once the first action worked, with its own field and action,
 *                 and closes after the last; a refused first action keeps the first question; "Keep" at the second
 *                 step closes without `onDone`.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K341; seasonal-mini-games apps/admin/src/ConfirmDialog.tsx `ask`, and the step-up
 *                 of Bingo's admin, at origin/master).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConfirmButton } from './Confirm.js';

afterEach(cleanup);

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe('Confirm input', () => {
  it('keeps the confirm button locked until the field is long enough and gives the action the trimmed text', async () => {
    const action = vi.fn(() => Promise.resolve());
    render(
      <ConfirmButton
        label="Suspend"
        question="Suspend this account?"
        confirmLabel="Suspend"
        input={{ label: 'Reason (goes into the audit log)', minLength: 5 }}
        action={action}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Suspend' }));
    const field = screen.getByLabelText('Reason (goes into the audit log)');
    expect(document.activeElement).toBe(field);
    const confirm = (): HTMLButtonElement =>
      screen.getByRole<HTMLButtonElement>('button', { name: 'Suspend' });
    expect(confirm().disabled).toBe(true);
    fireEvent.change(field, { target: { value: '  abc ' } });
    expect(confirm().disabled).toBe(true);
    fireEvent.change(field, { target: { value: '  abcde ' } });
    expect(confirm().disabled).toBe(false);
    fireEvent.click(confirm());
    await settle();
    expect(action).toHaveBeenCalledWith('abcde');
  });

  it('is a password field that keeps the text as typed', async () => {
    const action = vi.fn(() => Promise.resolve());
    render(
      <ConfirmButton
        label="Delete"
        question="Delete the account?"
        confirmLabel="Delete"
        input={{ label: 'Password', type: 'password' }}
        action={action}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    const field = screen.getByLabelText<HTMLInputElement>('Password');
    expect(field.type).toBe('password');
    fireEvent.change(field, { target: { value: ' secret ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await settle();
    expect(action).toHaveBeenCalledWith(' secret ');
  });
});

function TwoSteps(p: {
  readonly first: () => Promise<unknown>;
  readonly second: (code: string) => Promise<unknown>;
  readonly onDone: () => void;
}): React.ReactElement {
  return (
    <ConfirmButton
      label="Change role"
      question="Make this account an admin?"
      confirmLabel="Continue"
      action={p.first}
      onDone={p.onDone}
      after={{
        question: 'Enter the code of your authenticator app.',
        confirmLabel: 'Confirm',
        keepLabel: 'Cancel',
        input: { label: 'Code', minLength: 6 },
        action: p.second,
      }}
    />
  );
}

describe('Confirm after', () => {
  it('asks the second question in the same place once the first worked, and closes after the last', async () => {
    const first = vi.fn(() => Promise.resolve());
    const second = vi.fn(() => Promise.resolve());
    const onDone = vi.fn();
    render(<TwoSteps first={first} second={second} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Change role' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await settle();
    expect(first).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByText('Enter the code of your authenticator app.')).toBeTruthy();
    expect(screen.getAllByRole('group')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await settle();
    expect(second).toHaveBeenCalledWith('123456');
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('stays at the first question where its action is refused, and the second step can be left with its own word', async () => {
    const first = vi.fn(() => Promise.resolve({ ok: false, error: 'not allowed now' }));
    const onDone = vi.fn();
    render(<TwoSteps first={first} second={() => Promise.resolve()} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Change role' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await settle();
    expect(screen.getByText('not allowed now')).toBeTruthy();
    expect(screen.queryByLabelText('Code')).toBeNull();
    first.mockResolvedValue({ ok: true } as never);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await settle();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByRole('button', { name: 'Change role' })).toBeTruthy();
  });
});
