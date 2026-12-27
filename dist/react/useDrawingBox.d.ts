/**
 * @file   src/react/useDrawingBox.ts
 * @brief  The box a game's own drawing may fill, as React state (../drawingBox).
 *
 * Responsibility: `const { ref, box } = useDrawingBox({ least })`: `ref` goes on the element the drawing
 *                 fills, `box` is null until it is measured and then its width, height, scale, least
 *                 height and the height in sight. A new box is rendered before the next paint. A `least` function that reads
 *                 what the game shows is given a new identity when that changes (`useCallback`), and
 *                 the box is measured again.
 * Depends on:     react, ../drawingBox, ./useWatchedBox
 * Used by:        a game's own drawing
 * Source:         new in the kit.
 */
import { type RefCallback } from 'react';
import { type DrawingBox, type DrawingBoxOptions } from '../drawingBox.js';
export declare function useDrawingBox<E extends HTMLElement = HTMLDivElement>(options?: DrawingBoxOptions): {
    readonly ref: RefCallback<E>;
    readonly box: DrawingBox | null;
};
