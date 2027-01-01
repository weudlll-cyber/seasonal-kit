// @vitest-environment jsdom
/**
 * @file   src/react/load.test.tsx
 * @brief  `useLoad` and `LoadState`: a failure is shown, never swallowed, and "Try again" asks again (K263).
 *
 * Responsibility: loading is busy and says so; ready gives the value; a rejection, a throw and a non-error
 *                 rejection each end as the failed sentence with a retry button, and that button calls
 *                 the fetcher again and shows loading again, not the old value; a late answer of an
 *                 earlier key is dropped; empty and unavailable show the caller's sentence.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K263).
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../apiClient.js';
import { LoadState } from './LoadState.js';
import { useLoad } from './useLoad.js';

afterEach(cleanup);

// A page that loads a list, as a project would write it.
function List(p: {
  readonly fetcher: () => Promise<string[]>;
  readonly keyed?: string;
}): ReactElement {
  const load = useLoad(p.fetcher, p.keyed);
  if (load.kind === 'loading') return <LoadState status="loading" />;
  if (load.kind === 'failed') {
    return (
      <LoadState status="failed" onRetry={load.retry}>
        {load.error}
      </LoadState>
    );
  }
  if (load.value.length === 0) return <LoadState status="empty">No matches yet.</LoadState>;
  return (
    <ul>
      {load.value.map((v) => (
        <li key={v}>{v}</li>
      ))}
    </ul>
  );
}

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

describe('useLoad with LoadState', () => {
  it('shows loading, busy, until the answer and then the list', async () => {
    let done: (v: string[]) => void = () => undefined;
    render(
      <List
        fetcher={() =>
          new Promise<string[]>((r) => {
            done = r;
          })
        }
      />,
    );
    const busy = screen.getByRole('status');
    expect(busy.getAttribute('aria-busy')).toBe('true');
    expect(busy.textContent).toBe('Loading…');
    await act(async () => {
      done(['Anna']);
      await Promise.resolve();
    });
    expect(screen.getByText('Anna')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the sentence of a failure with "Try again", and the button calls the fetcher again', async () => {
    const fetcher = vi
      .fn<() => Promise<string[]>>()
      .mockRejectedValueOnce(new ApiError(0, 'NO_ANSWER'))
      .mockResolvedValueOnce(['Anna']);
    render(<List fetcher={fetcher} />);
    await settle();
    expect(screen.getByRole('alert').textContent).toContain('the server did not answer');
    expect(fetcher).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // Loading again, not the failure or an old value, while the second call runs.
    expect(screen.getByRole('status').textContent).toBe('Loading…');
    await settle();
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Anna')).toBeTruthy();
  });

  it('swallows no failure: a throw at once ends as failed, and its message is not shown', async () => {
    render(
      <List
        fetcher={() => {
          throw new Error('boom 10.0.0.1');
        }}
      />,
    );
    await settle();
    expect(screen.getByRole('alert').textContent).toContain('something went wrong');
    expect(screen.getByRole('alert').textContent).not.toContain('10.0.0.1');
  });
});

describe('useLoad with LoadState, keyed', () => {
  it('drops a late answer of an earlier key and shows loading for the new one', async () => {
    let first: (v: string[]) => void = () => undefined;
    const fetcher = vi
      .fn<() => Promise<string[]>>()
      .mockImplementationOnce(
        () =>
          new Promise<string[]>((r) => {
            first = r;
          }),
      )
      .mockImplementationOnce(() => new Promise<string[]>(() => undefined));
    const view = render(<List fetcher={fetcher} keyed="a" />);
    view.rerender(<List fetcher={fetcher} keyed="b" />);
    await act(async () => {
      first(['Old']);
      await Promise.resolve();
    });
    expect(screen.queryByText('Old')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Loading…');
  });
});

describe('LoadState', () => {
  it('shows the caller’s sentence for empty and unavailable, and a skeleton that is still read as loading', () => {
    const view = render(<LoadState status="empty">No matches yet.</LoadState>);
    expect(screen.getByText('No matches yet.').getAttribute('data-sk-state')).toBe('empty');
    view.rerender(<LoadState status="unavailable">Boards are switched off.</LoadState>);
    expect(screen.getByText('Boards are switched off.').getAttribute('data-sk-state')).toBe(
      'unavailable',
    );
    view.rerender(<LoadState status="loading" skeleton />);
    expect(screen.getByRole('status').textContent).toBe('Loading…');
    expect(document.querySelector('.sk-load-skeleton')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('puts the game’s test id, title and class on the block in every state (K350)', () => {
    const own = { 'data-testid': 'mine', title: 'Hint', className: 'game-load' };
    const view = render(<LoadState status="loading" {...own} />);
    const check = (base: string): void => {
      const el = screen.getByTestId('mine');
      expect(el.getAttribute('title')).toBe('Hint');
      expect(el.className).toBe(`${base} game-load`);
    };
    check('sk-load-state');
    view.rerender(
      <LoadState status="failed" onRetry={vi.fn()} {...own}>
        Failed
      </LoadState>,
    );
    check('sk-load-state sk-load-state--failed');
    view.rerender(
      <LoadState status="empty" {...own}>
        Nothing
      </LoadState>,
    );
    check('sk-load-state');
  });

  it('takes the game’s own sentence for loading and its own words for the retry button (K347)', () => {
    const view = render(<LoadState status="loading">Loading the match…</LoadState>);
    expect(screen.getByRole('status').textContent).toBe('Loading the match…');
    view.rerender(
      <LoadState status="loading" skeleton>
        Loading the match…
      </LoadState>,
    );
    expect(screen.getByRole('status').textContent).toBe('Loading the match…');
    const retry = vi.fn();
    view.rerender(
      <LoadState status="failed" onRetry={retry} retryLabel="Ask again">
        The match did not load.
      </LoadState>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ask again' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
