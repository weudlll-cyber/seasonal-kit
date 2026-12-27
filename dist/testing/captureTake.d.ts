import { type Size, type Theme } from './screens.js';
export type Mode = 'alone' | 'embedded';
export interface TakeEntry {
    readonly screen: string;
    readonly size: string;
    readonly scheme: Theme;
    readonly mode: Mode;
    readonly file: string;
    readonly notComparable?: string;
}
export declare const TAKE_FILE = "take.json";
export declare function fileOf(screen: string, size: Size, scheme: Theme, mode: Mode): string;
export declare const keyOf: (e: Pick<TakeEntry, "screen" | "size" | "scheme" | "mode">) => string;
export declare function readTake(dir: string): TakeEntry[];
export declare function writeTake(dir: string, entries: readonly TakeEntry[]): void;
export declare function earlierEntries(out: string, screens: readonly {
    name: string;
}[]): TakeEntry[];
