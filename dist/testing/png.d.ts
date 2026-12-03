export interface Raster {
    readonly width: number;
    readonly height: number;
    readonly data: Uint8Array;
}
export declare function encodePng(raster: Raster): Buffer;
export declare function decodePng(png: Buffer): Raster;
