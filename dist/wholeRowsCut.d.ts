/**
 * @file   src/wholeRowsCut.ts
 * @brief  What a list box cut to whole rows is lower by, and how that is set, undone and lifted.
 *
 * Responsibility: `setCut(box, cut, full)` makes the box `full - cut` px high (its inline `max-height`;
 *                 `--sk-scroll-cut` says by how much, ./scrollMore reads it) and `release(box)` puts the
 *                 height the layout gives it back, a game's own inline `max-height` included. A cut box
 *                 is that much lower, so what stands below moves up (since v0.64.4). The fit must not
 *                 see that, or a screen would grow into the room, its rows with it, and be cut anew:
 *                 `liftCuts(root, box)` gives every cut box in them its full height while the fit
 *                 measures (./fitMeasure) and returns what puts the cuts back; what ./wholeRowsRoom set
 *                 is taken back and lifted with them.
 *                 Where lowering the box would move nothing (it is the last thing in a parent that keeps
 *                 its height), the box keeps its height instead and its sign's strip takes the cut, so the
 *                 sign stands at the parent's foot and no band is blank under it (v0.66.2).
 *                 `holdBack(box, rows)` hides the rows a cut will take away and changes no size, for a
 *                 size observer's delivery; `unhold` shows them again, and `release` does too.
 * Depends on:     ./wholeRowsRoom
 * Used by:        ./wholeRows, ./fitMeasure
 * Source:         new in the kit.
 */
export declare const cutOf: (box: HTMLElement) => number;
export declare const loweredOf: (box: HTMLElement) => number;
export declare function setCut(box: HTMLElement, cut: number, full: number): void;
export declare function holdBack(box: HTMLElement, rows: readonly Element[]): void;
export declare function unhold(box: HTMLElement): void;
export declare function uncut(box: HTMLElement): void;
export declare function release(box: HTMLElement): void;
export declare function liftCuts(root: HTMLElement, box: HTMLElement): () => void;
