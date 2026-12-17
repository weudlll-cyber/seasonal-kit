/**
 * @file   src/fitMemory.ts
 * @brief  What a fitting leaves to the next one: its scale, and the screen's shape at that scale.
 *
 * Responsibility: a screen is often fitted again although nothing that decides its scale changed
 *                 (a game names a new signature, a font loads). `keep(root, box, scale, used)` notes
 *                 the scale, the box's size, what the parts took and the size of every element of the
 *                 screen; `recall(root, box)` gives the scale back while the root still has it, and
 *                 says whether nothing on the screen became smaller since (`holds`): then no larger
 *                 scale can fit, so the standing one is the answer and ./fitSettle writes nothing.
 *                 What lies inside a box that scrolls by design does not count: only the box does.
 * Source:         new in the kit (v0.64.0, DECISIONS K180).
 */
import type { Fitting } from './fitMeasure.js';
interface Kept {
    readonly box: HTMLElement;
    readonly room: string;
    readonly scale: number;
    readonly used: number;
    readonly wide: boolean;
    readonly ceiling: number;
    readonly shape: readonly number[];
}
export declare function forget(root: HTMLElement): void;
export declare function keep(root: HTMLElement, box: HTMLElement, fitted: Pick<Kept, 'scale' | 'used' | 'wide' | 'ceiling'>): void;
export interface Recalled {
    readonly scale: number;
    readonly holds: (now: Fitting, ceiling: number) => boolean;
}
export declare function recall(root: HTMLElement, box: HTMLElement): Recalled | null;
export {};
