export interface Pin {
    readonly room: number;
    readonly own: HTMLElement | undefined;
}
export declare function withCopyHidden<T>(box: HTMLElement, read: (pin: Pin) => T): T;
