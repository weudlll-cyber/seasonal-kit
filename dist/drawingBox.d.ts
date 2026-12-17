export interface DrawingBox {
    readonly width: number;
    readonly height: number;
    readonly fit: number;
    readonly least: number;
    readonly inSight: number;
}
export interface DrawingBoxOptions {
    readonly least?: number | ((width: number) => number) | undefined;
}
export declare function watchDrawingBox(el: HTMLElement, options: DrawingBoxOptions, onBox: (box: DrawingBox) => void): () => void;
