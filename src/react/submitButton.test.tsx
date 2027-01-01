// @vitest-environment jsdom
/**
 * @file   src/react/submitButton.test.tsx
 * @brief  `ActionButton submit`: the kit's button as a form's submit button (K338).
 *
 * Responsibility: the button is `type="submit"` and runs its action once for a press, with no native submit
 *                 (no reload) and the busy state and the error line of any `ActionButton`; a field the browser
 *                 finds invalid (`required`) stops it before the action; without `submit` it stays
 *                 `type="button"`. Enter in a field is the browser's click on the form's submit button, which is the
 *                 press tested here; the real key is proved in the showcase (`showcase/blocks.spec.ts`).
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K338; the website's adoption of base blocks, PR 190, found no submit button).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../apiClient.js';
import { ActionButton } from './ActionButton.js';

afterEach(cleanup);

const send = (): HTMLButtonElement =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Send' });

function Sample(p: {
  readonly action: () => Promise<unknown>;
  readonly onSubmit?: () => void;
  readonly submit?: boolean;
}): React.ReactElement {
  return (
    <form onSubmit={p.onSubmit}>
      <input aria-label="Name" required />
      <ActionButton action={p.action} {...(p.submit === false ? {} : { submit: true })}>
        Send
      </ActionButton>
    </form>
  );
}

describe('ActionButton submit', () => {
  it('is the form’s submit button and runs the action once, without a native submit', async () => {
    const action = vi.fn(() => Promise.resolve());
    const onSubmit = vi.fn();
    render(<Sample action={action} onSubmit={onSubmit} />);
    expect(send().type).toBe('submit');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    fireEvent.click(send());
    await act(async () => {
      await Promise.resolve();
    });
    expect(action).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not run while a field is invalid, and the browser says which', () => {
    const action = vi.fn(() => Promise.resolve());
    render(<Sample action={action} />);
    const report = vi.spyOn(HTMLFormElement.prototype, 'reportValidity');
    fireEvent.click(send());
    expect(report).toHaveBeenCalledTimes(1);
    expect(action).not.toHaveBeenCalled();
  });

  it('shows the error line and the busy state as an ActionButton does', async () => {
    let fail: (e: unknown) => void = () => undefined;
    const action = (): Promise<unknown> =>
      new Promise((_resolve, reject) => {
        fail = reject;
      });
    render(<Sample action={action} />);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    fireEvent.click(send());
    expect(send().disabled).toBe(true);
    expect(send().getAttribute('aria-busy')).toBe('true');
    await act(async () => {
      fail(new ApiError(409, 'TAKEN', null, { error: 'that name is taken' }));
      await Promise.resolve();
    });
    expect(screen.getByRole('alert').textContent).toBe('that name is taken');
    expect(send().disabled).toBe(false);
  });

  it('stays a plain button where `submit` is not given', () => {
    render(<Sample action={() => Promise.resolve()} submit={false} />);
    expect(send().type).toBe('button');
  });
});
