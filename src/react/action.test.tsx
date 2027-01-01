// @vitest-environment jsdom
/**
 * @file   src/react/action.test.tsx
 * @brief  `useAction` and `ActionButton`: busy blocks a second run, a failure shows one sentence (K263).
 *
 * Responsibility: a second click while the action runs does nothing; the button is disabled and
 *                 `aria-busy` while it runs and keeps its label; an `ApiError`, a refused ack and any
 *                 other failure become one plain sentence (status 0: "the server did not answer");
 *                 a worked action clears the sentence and calls `onDone`; `busyLabel` replaces the
 *                 label only while busy.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../apiClient.js';
import { ActionButton } from './ActionButton.js';
import { sentenceOf } from './useAction.js';

afterEach(cleanup);

// An action that settles when the test says so.
function pending(): {
  action: () => Promise<unknown>;
  done: (v?: unknown) => void;
  fail: (e: unknown) => void;
} {
  let done: (v?: unknown) => void = () => undefined;
  let fail: (e: unknown) => void = () => undefined;
  const promise = new Promise<unknown>((resolve, reject) => {
    done = resolve;
    fail = reject;
  });
  return { action: () => promise, done, fail };
}

const button = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button');

describe('ActionButton', () => {
  it('is disabled and busy while the action runs, and a second click does nothing', async () => {
    const run = pending();
    const spy = vi.fn(run.action);
    render(<ActionButton action={spy}>Save</ActionButton>);
    fireEvent.click(button());
    fireEvent.click(button());
    expect(spy).toHaveBeenCalledTimes(1);
    expect(button().disabled).toBe(true);
    expect(button().getAttribute('aria-busy')).toBe('true');
    // The label stays: no swap unless the caller gives one.
    expect(button().textContent).toBe('Save');
    await act(async () => {
      run.done();
      await Promise.resolve();
    });
    expect(button().disabled).toBe(false);
    expect(button().getAttribute('aria-busy')).toBe('false');
  });

  it('shows the busy label only while it runs', async () => {
    const run = pending();
    render(
      <ActionButton action={run.action} busyLabel="Saving…">
        Save
      </ActionButton>,
    );
    fireEvent.click(button());
    expect(button().textContent).toBe('Saving…');
    await act(async () => {
      run.done();
      await Promise.resolve();
    });
    expect(button().textContent).toBe('Save');
  });
});

describe('ActionButton failures', () => {
  it('shows the server sentence of a refusal under the button, tied to it', async () => {
    const run = pending();
    render(<ActionButton action={run.action}>Save</ActionButton>);
    fireEvent.click(button());
    await act(async () => {
      run.fail(new ApiError(409, 'TAKEN', null, { error: 'that name is taken' }));
      await Promise.resolve();
    });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('that name is taken');
    expect(button().getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('says the server did not answer for status 0 and calls a refused ack by its sentence', async () => {
    const down = pending();
    const view = render(<ActionButton action={down.action}>Save</ActionButton>);
    fireEvent.click(button());
    await act(async () => {
      down.fail(new ApiError(0, 'NO_ANSWER'));
      await Promise.resolve();
    });
    expect(screen.getByRole('alert').textContent).toBe('the server did not answer');
    view.unmount();
    render(
      <ActionButton action={() => Promise.resolve({ ok: false, error: 'not allowed' })}>
        Go
      </ActionButton>,
    );
    fireEvent.click(button());
    expect((await screen.findByRole('alert')).textContent).toBe('not allowed');
  });
});

describe('ActionButton results', () => {
  it('clears the sentence when the next run works, and tells the caller', async () => {
    const onDone = vi.fn();
    let calls = 0;
    render(
      <ActionButton
        action={() =>
          calls++ === 0 ? Promise.reject(new Error('x')) : Promise.resolve({ ok: true })
        }
        onDone={onDone}
      >
        Go
      </ActionButton>,
    );
    fireEvent.click(button());
    expect((await screen.findByRole('alert')).textContent).toBe('something went wrong');
    expect(onDone).not.toHaveBeenCalled();
    fireEvent.click(button());
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('stays disabled when the caller says so', () => {
    render(
      <ActionButton action={() => Promise.resolve()} disabled tone="danger">
        Delete
      </ActionButton>,
    );
    expect(button().disabled).toBe(true);
    expect(button().className).toContain('sk-btn--danger');
  });
});

describe('ActionButton marks (K350)', () => {
  it('puts the game’s test id, title and class on the button itself', () => {
    render(
      <ActionButton
        action={() => Promise.resolve()}
        data-testid="save"
        title="Save the match"
        className="game-save"
      >
        Save
      </ActionButton>,
    );
    expect(button().getAttribute('data-testid')).toBe('save');
    expect(button().getAttribute('title')).toBe('Save the match');
    expect(button().className).toBe('sk-btn game-save');
  });
});

describe('sentenceOf', () => {
  it('prefers the server sentence, then its reason, then the status', () => {
    expect(sentenceOf(new ApiError(400, 'BAD', null, { error: 'too short' }))).toBe('too short');
    expect(sentenceOf(new ApiError(400, 'BAD', 'weak password', {}))).toBe('weak password');
    expect(sentenceOf(new ApiError(500, 'ERROR'))).toBe('the server answered 500');
  });

  it('never shows the message of a foreign error', () => {
    expect(sentenceOf(new Error('ECONNRESET at 10.0.0.1'))).toBe('something went wrong');
  });

  it('puts the game’s own sentence in the place of the kit’s, and the server’s sentence first (K347)', () => {
    const words = {
      failed: 'The match could not be saved.',
      noAnswer: 'No connection to the match.',
      answered: (status: number) => `The match said ${String(status)}.`,
    };
    expect(sentenceOf(new Error('x'), words)).toBe('The match could not be saved.');
    expect(sentenceOf(new ApiError(0, 'NO_ANSWER'), words)).toBe('No connection to the match.');
    expect(sentenceOf(new ApiError(500, 'ERROR'), words)).toBe('The match said 500.');
    expect(sentenceOf(new ApiError(400, 'BAD', null, { error: 'too short' }), words)).toBe(
      'too short',
    );
    // A sentence left out keeps the kit's.
    expect(sentenceOf(new ApiError(500, 'ERROR'), { failed: 'x' })).toBe('the server answered 500');
  });

  it('shows the game’s sentence under the button, for a throw and for a refused ack (K347)', async () => {
    const words = { failed: 'The match could not be saved.', refused: 'The match said no.' };
    const view = render(
      <ActionButton action={() => Promise.reject(new Error('x'))} words={words}>
        Save
      </ActionButton>,
    );
    fireEvent.click(button());
    expect((await screen.findByRole('alert')).textContent).toBe('The match could not be saved.');
    view.unmount();
    render(
      <ActionButton action={() => Promise.resolve({ ok: false })} words={words}>
        Save
      </ActionButton>,
    );
    fireEvent.click(button());
    expect((await screen.findByRole('alert')).textContent).toBe('The match said no.');
  });
});
