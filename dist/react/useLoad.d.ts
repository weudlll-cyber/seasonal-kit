export type Load<T> = {
    readonly kind: 'loading';
    readonly retry: () => void;
} | {
    readonly kind: 'failed';
    readonly error: string;
    readonly retry: () => void;
} | {
    readonly kind: 'ready';
    readonly value: T;
    readonly retry: () => void;
};
export declare function useLoad<T>(fetcher: () => Promise<T>, key?: string): Load<T>;
