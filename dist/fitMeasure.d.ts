export interface Fitting {
    readonly used: number;
    readonly room: number;
    readonly collapsed?: true;
}
export declare const limitOf: ({ room }: Fitting) => number;
export declare function partsOf(root: HTMLElement): HTMLElement[];
export declare function naturalBottoms(items: ReadonlyArray<readonly [HTMLElement, number]>): number[];
export declare function ungrow(parts: readonly HTMLElement[]): () => void;
export declare function sameReading(a: Fitting, b: Fitting): boolean;
export declare function measure(root: HTMLElement, box: HTMLElement): Fitting;
