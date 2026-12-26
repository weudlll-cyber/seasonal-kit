/**
 * @file   src/react/usePinFit.ts
 * @brief  Whether a part fits pinned in the docked screen's room in sight, as React state (../pinFit).
 *
 * Responsibility: `const { ref, pin } = usePinFit({ share })`: `ref` goes on the part that is to stay above
 *                 the screen's content, `pin` is null until it is measured and then `{ pinned, height,
 *                 room }`. A new answer is rendered before the next paint. The part is marked
 *                 `data-sk-pin="pinned"` or `"free"`.
 * Depends on:     react, ../pinFit, ./useWatchedBox
 * Used by:        a game's pinned row (Seasonal Cases' prize row)
 * Source:         new in the kit (v0.66.4), after ./useDrawingBox.
 */
import { type RefCallback } from 'react';
import { type PinFit, type PinFitOptions } from '../pinFit.js';
export declare function usePinFit<E extends HTMLElement = HTMLDivElement>(options?: PinFitOptions): {
    readonly ref: RefCallback<E>;
    readonly pin: PinFit | null;
};
