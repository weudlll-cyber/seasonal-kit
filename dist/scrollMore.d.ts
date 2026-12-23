export declare const floorIsOff: (box: HTMLElement) => boolean;
export declare function keepFloor(box: HTMLElement, overflows: () => boolean): void;
export declare const stripShown: (box: HTMLElement) => number;
export declare const stripWhenScrolling: (box: HTMLElement) => number;
export declare function watchMore(box: HTMLElement, onChange?: (more: boolean) => void, deep?: boolean): () => void;
