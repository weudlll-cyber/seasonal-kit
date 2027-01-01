import { type ActionWords } from './useAction.js';
interface Hands<T> {
    readonly retry: () => void;
    readonly set: (value: T) => void;
}
export type Load<T> = ({
    readonly kind: 'loading';
} & Hands<T>) | ({
    readonly kind: 'failed';
    readonly error: string;
} & Hands<T>) | ({
    readonly kind: 'ready';
    readonly value: T;
    readonly refreshing: boolean;
} & Hands<T>);
export interface LoadOptions<T> {
    readonly keepLast?: boolean;
    readonly onMissing?: () => T;
    readonly words?: ActionWords;
}
export declare function useLoad<T>(fetcher: () => Promise<T>, key?: string, options?: LoadOptions<T>): Load<T>;
export {};
