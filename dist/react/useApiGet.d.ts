import { ApiError, type Api } from '../apiClient.js';
export type Loaded<T> = {
    readonly kind: 'idle';
} | {
    readonly kind: 'loading';
} | {
    readonly kind: 'failed';
    readonly error: ApiError;
} | {
    readonly kind: 'ready';
    readonly value: T;
};
export declare function useApiGet<T>(api: Api, path: string | null): Loaded<T>;
/**
 * `useApiGet` and a way to ask again (K352): `retry()` asks for the same path once more and shows `loading` while it
 * runs, as a new path does. It keeps its identity. The answer is `state`; the whole `ApiError` stays in `failed`.
 */
export declare function useApiGetRetry<T>(api: Api, path: string | null): {
    readonly state: Loaded<T>;
    readonly retry: () => void;
};
