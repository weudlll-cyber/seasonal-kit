export type DockView = 'desktop' | 'phone';
export declare const SWITCH_REM: {
    readonly phoneWidth: 56.25;
    readonly step640: 40;
    readonly step600: 37.5;
    readonly step400: 25;
    readonly step360: 22.5;
    readonly signedInAs: 100;
    readonly lowStrip: 47.5;
    readonly lowSheet: 40;
};
export interface ViewReading {
    readonly view: DockView;
    readonly marks: Readonly<Record<string, boolean>>;
}
export declare function rootFontPx(): number;
export declare function readView(width: number, height: number, rootPx: number): ViewReading;
export declare const viewWidthPx: () => number;
export declare const viewHeightPx: () => number;
type Listener = (view: DockView, changed: boolean) => void;
export declare function watchView(listener?: Listener): () => void;
export declare const viewNow: () => DockView;
export {};
