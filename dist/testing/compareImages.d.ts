import { type Difference, type Region } from './reviewDifference.js';
export declare const PIXEL_DELTA = 48;
export declare const MIN_PIXELS = 16;
interface Box {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}
export interface Comparison {
    readonly changed: boolean;
    readonly pixels: number;
    readonly box: Box | null;
    readonly region: Region | null;
    readonly difference: Difference | null;
    readonly picture: {
        readonly width: number;
        readonly height: number;
    };
    readonly sideBySide: Buffer | null;
}
export declare function compareImages(oldPng: Buffer, newPng: Buffer): Comparison;
export {};
