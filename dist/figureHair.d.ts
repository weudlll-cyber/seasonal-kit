export interface Head {
    readonly w: number;
    readonly hh: number;
    readonly top: number;
}
export declare const CY = -20;
export declare const HEADS: readonly Head[];
export interface HairLayers {
    readonly back: string;
    readonly top: string;
    readonly cap: string;
}
export declare function hairLayers(hair: number, h: Head, colour: string, headwear: number): HairLayers;
export declare function beard(id: number, h: Head, colour: string): string;
