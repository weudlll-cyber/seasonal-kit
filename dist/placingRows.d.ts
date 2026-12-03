/**
 * @file   src/placingRows.ts
 * @brief  What counts as one placing's row in a result: the default selector (v0.50.1, K138).
 *
 * Responsibility: one place for the selector the result frame measures its placings' rows by
 *                 (./react/usePlacingsFloor) and the sweep looks at them by (./testing/sweepFloors),
 *                 so the two never differ. A game with other markup passes its own to
 *                 `ResultFrame` (`placingRows`) and names it in its sweep floor.
 * Source:         new in the kit.
 */
export declare const PLACING_ROWS = "[data-sk-row], li, tbody tr, [role=\"row\"]";
