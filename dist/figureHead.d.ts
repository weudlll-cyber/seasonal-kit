export interface HeadLook {
    readonly head: number;
    readonly skin: string;
    readonly line: string;
    readonly expression: number;
    readonly hair: number;
    readonly hairColour: string;
    readonly beard: number;
    readonly glasses: number;
    readonly headwear: number;
    readonly headwearColour: string;
}
export declare function head(look: HeadLook): string;
