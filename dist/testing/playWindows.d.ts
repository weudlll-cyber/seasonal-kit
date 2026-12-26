import { type Size } from './screens.js';
export interface PlayWindow extends Size {
    readonly font?: number;
}
export declare const PLAY_DAY: readonly PlayWindow[];
export declare const PLAY_NIGHT: readonly PlayWindow[];
export declare const windowName: (w: PlayWindow) => string;
export declare function playWindows(set: string, part: string | undefined): readonly PlayWindow[];
