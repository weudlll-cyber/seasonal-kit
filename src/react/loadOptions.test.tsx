// @vitest-environment jsdom
/**
 * @file   src/react/loadOptions.test.tsx
 * @brief  `useLoad`'s options: the last answer kept, an edited copy held, a 404 as a value, the game's words (K351).
 *
 * Responsibility: with `keepLast` a new key or a retry shows the last answer as `ready` with `refreshing: true`
 *                 (the first load is still `loading`); without it the old value is never shown; `set` puts an edited
 *                 copy in place of the answer until the next load, which then wins; `onMissing` turns a 404 (and only
 *                 a 404) into a ready value; `words` give the failure its own sentence.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit (K351); the wishes of seasonal-cases (KF-B) and seasonal-mini-games.
 */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ApiError } from '../apiClient.js';
import { type Load, type LoadOptions, useLoad } from './useLoad.js';

afterEach(cleanup);

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

// A hook under test with a key the test moves.
function setup(fetcher: () => Promise<string>, options?: LoadOptions<string>) {
  return renderHook(({ key }: { key: string }) => useLoad(fetcher, key, options), {
    initialProps: { key: 'a' },
  });
}

const valueOf = (load: Load<string>): string => (load.kind === 'ready' ? load.value : load.kind);

describe('useLoad keepLast', () => {
  it('shows the last answer while the next one is asked for, and loading only the first time', async () => {
    let n = 0;
    const view = setup(() => Promise.resolve(`answer ${String(++n)}`), { keepLast: true });
    expect(view.result.current.kind).toBe('loading');
    await flush();
    expect(view.result.current).toMatchObject({
      kind: 'ready',
      value: 'answer 1',
      refreshing: false,
    });
    view.rerender({ key: 'b' });
    expect(view.result.current).toMatchObject({
      kind: 'ready',
      value: 'answer 1',
      refreshing: true,
    });
    await flush();
    expect(view.result.current).toMatchObject({
      kind: 'ready',
      value: 'answer 2',
      refreshing: false,
    });
  });

  it('goes back to loading without it, never showing the old value', async () => {
    const view = setup(() => Promise.resolve('x'));
    await flush();
    view.rerender({ key: 'b' });
    expect(view.result.current.kind).toBe('loading');
  });
});

describe('useLoad set', () => {
  it('holds an edited copy until the next load, and the next answer wins', async () => {
    let n = 0;
    const view = setup(() => Promise.resolve(`answer ${String(++n)}`), { keepLast: true });
    await flush();
    act(() => {
      view.result.current.set('edited');
    });
    expect(valueOf(view.result.current)).toBe('edited');
    // Asking again still shows the edit, as the last answer.
    act(() => {
      view.result.current.retry();
    });
    expect(view.result.current).toMatchObject({ value: 'edited', refreshing: true });
    await flush();
    expect(view.result.current).toMatchObject({ value: 'answer 2', refreshing: false });
  });
});

describe('useLoad onMissing and words', () => {
  it('reads a 404 as a value and every other failure as a failure', async () => {
    const missing = setup(() => Promise.reject(new ApiError(404, 'NOT_FOUND')), {
      onMissing: () => 'nothing yet',
    });
    await flush();
    expect(valueOf(missing.result.current)).toBe('nothing yet');
    const broken = setup(() => Promise.reject(new ApiError(500, 'ERROR')), {
      onMissing: () => 'nothing yet',
    });
    await flush();
    expect(broken.result.current).toMatchObject({
      kind: 'failed',
      error: 'the server answered 500',
    });
  });

  it('gives a failure the game’s own sentence', async () => {
    const view = setup(() => Promise.reject(new Error('x')), {
      words: { failed: 'The board did not load.' },
    });
    await flush();
    expect(view.result.current).toMatchObject({ kind: 'failed', error: 'The board did not load.' });
  });
});
