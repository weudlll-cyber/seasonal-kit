export interface Fitting {
    readonly used: number;
    readonly room: number;
    readonly wide?: true;
    readonly collapsed?: true;
}
export declare const limitOf: ({ room, wide }: Fitting) => number;
export declare function naturalBottoms(items: ReadonlyArray<readonly [HTMLElement, number]>): number[];
export declare function ungrow(parts: readonly HTMLElement[], box: HTMLElement): () => void;
export declare function measure(root: HTMLElement, box: HTMLElement): Fitting;
