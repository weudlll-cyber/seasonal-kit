/**
 * @file   src/fitScroll.ts
 * @brief  What a fitted screen says about itself after its fit: `data-sk-fit="fit"` or, as the last
 *         resort, `data-sk-fit="scroll"`, and how a list is read while it is fitted (prototype "simple fit").
 *
 * Responsibility: `markFit(root, box, scrolls)` marks the fitted root `fit` where its content fits the box,
 *                 `scroll` where even the scale floor leaves it over: then the box scrolls as a whole
 *                 (../css/fit.css, `overflow-y: auto`) and carries the same mark. The class `sk-scroll-box` is not
 *                 put on it: that class means a list, and the scroller of a whole screen is no list.
 *                 `clearFit(root, box)` takes every mark off (a new fitting starts clean). `markFloor` sets
 *                 `data-sk-fit-floor` while the scale stands at its floor. `reading(root, how)` puts the lists of
 *                 the screen in the state a measure needs: `whole` (every list as high as its rows, so what is
 *                 judged is the screen's content) or `least` (every list as low as its least rows, so what is
 *                 left over is what must scroll); `null` takes it off again (../css/fit.css). `trackScroll(box)`
 *                 notes where a watched box is scrolled (`scrollOf`), so a fitting does not lay the screen out again
 *                 just to read it.
 * Used by:        ./fit, ./fitSettle, ./fitMeasure, ./leastRows
 * Source:         new in the kit (owner decision of 2026-12-24, prototype).
 */
export declare const READING = "data-sk-reading";
export declare function trackScroll(box: HTMLElement): () => void;
export declare const scrollOf: (box: HTMLElement) => number;
export declare function keepScrolled(root: Element): () => void;
export declare function fitting(root: HTMLElement, on: boolean): void;
export declare function markFloor(root: HTMLElement, atFloor: boolean): void;
export declare function reading(root: HTMLElement, how: 'whole' | 'least' | null): void;
export declare function clearFit(root: HTMLElement, box: HTMLElement): void;
export declare function markFit(root: HTMLElement, box: HTMLElement, scrolls: boolean): void;
export declare function withoutMarks<T>(root: HTMLElement, box: HTMLElement, read: () => T): T;
