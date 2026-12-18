export interface PinFit {
    readonly pinned: boolean;
    readonly height: number;
    readonly room: number;
}
export interface PinFitOptions {
    readonly share?: number | undefined;
}
export declare function watchPinFit(el: HTMLElement, options: PinFitOptions, onPin: (pin: PinFit) => void): () => void;
