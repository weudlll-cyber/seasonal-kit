/**
 * @file   src/apiClientTimeout.test.ts
 * @brief  A call of the API client that gets no answer in time fails like any call without one
 *         (BACKLOG 261).
 *
 * Responsibility: every call carries an `AbortSignal`; a fetch that never answers ends as
 *                 `ApiError` status 0, code `NO_ANSWER` after the default 10 s, the client's
 *                 `timeoutMs` or the call's own; an answer whose body is cut off by the time is no
 *                 answer either; an answer in time is untouched; a `retry` has a time of its own.
 * Depends on:     vitest
 * Source:         new in the kit (BACKLOG 261, found 2026-12-25 reviewing Mini Games).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, createApiClient } from './apiClient.js';

afterEach(() => {
  vi.restoreAllMocks();
});

// A fetch that never answers; it ends only when its signal aborts, as the browser's does.
const silent = vi.fn(
  (_url: unknown, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('aborted', 'TimeoutError'));
      });
    }),
);

const noAnswer = async (promise: Promise<unknown>): Promise<ApiError> => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
};

describe('the time a call may take', () => {
  it('asks for 10 s unless told otherwise', async () => {
    const spy = vi.spyOn(AbortSignal, 'timeout');
    const send = vi.fn(() => Promise.resolve(new Response('{}', { status: 200 })));
    await createApiClient({ basePath: '/x/', fetch: send })('/a');
    await createApiClient({ basePath: '/x/', fetch: send, timeoutMs: 3_000 })('/a');
    await createApiClient({ basePath: '/x/', fetch: send, timeoutMs: 3_000 })('/a', {
      timeoutMs: 500,
    });
    expect(spy.mock.calls.map(([ms]) => ms)).toEqual([10_000, 3_000, 500]);
  });

  it('takes the client`s time, and the call`s own before it', async () => {
    const api = createApiClient({ basePath: '/x/', fetch: silent, timeoutMs: 20 });
    expect((await noAnswer(api('/slow'))).code).toBe('NO_ANSWER');
    const patient = createApiClient({ basePath: '/x/', fetch: silent, timeoutMs: 60_000 });
    expect((await noAnswer(patient('/slow', { timeoutMs: 20 }))).code).toBe('NO_ANSWER');
  });

});

describe('the time a call may take: the body, and a second sending', () => {
  it('is no answer when the time runs out while the body is read', async () => {
    const send = vi.fn((_url: unknown, init?: RequestInit) => {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('{"a":'));
          // As the browser's does: an aborted request errors the body it was still sending.
          init?.signal?.addEventListener('abort', () => {
            controller.error(new DOMException('aborted', 'TimeoutError'));
          });
        },
      });
      return Promise.resolve(new Response(body, { status: 200 }));
    });
    const api = createApiClient({ basePath: '/x/', fetch: send, timeoutMs: 20 });
    const error = await noAnswer(api('/half'));
    expect([error.status, error.code]).toEqual([0, 'NO_ANSWER']);
  });

  it('leaves an answer in time alone', async () => {
    const send = vi.fn(() => Promise.resolve(new Response('{"a":1}', { status: 200 })));
    const api = createApiClient({ basePath: '/x/', fetch: send, timeoutMs: 1_000 });
    expect(await api('/ok')).toEqual({ a: 1 });
  });

  it('gives a second sending its own time', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce(new Response('{"code":"AUTH_STEP_UP_REQUIRED"}', { status: 403 }))
      .mockImplementation(silent);
    const api = createApiClient({
      basePath: '/x/',
      fetch: send as typeof fetch,
      timeoutMs: 20,
      retry: () => true,
    });
    expect((await noAnswer(api('/step'))).code).toBe('NO_ANSWER');
    expect(send).toHaveBeenCalledTimes(2);
    const first = send.mock.calls[0] as [string, RequestInit];
    const second = send.mock.calls[1] as [string, RequestInit];
    expect(second[1].signal).not.toBe(first[1].signal);
  });
});
