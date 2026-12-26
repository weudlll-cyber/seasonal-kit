/**
 * Where the first `rows` lines of the box's rows end, in px from the top edge of the box's content, with the room of the
 * viewer's own row where it is held (K261, owner decision of 2026-12-26: three rows of the others and the held own row,
 * so four are reserved when there is one). Cards side by side are one line; a head row is no line. The one reading
 * behind a list's least height (`watchLeastRows` here) and the placings' floor (`usePlacingsFloor`). Null without a row
 * laid out. `selector` names the rows (a game's own for the placings).
 */
export declare function shownEnd(box: HTMLElement, rows: number, selector?: string): number | null;
export declare function renewLeast(root: Element): void;
export declare function watchLeastRows(part: HTMLElement, rows: number): () => void;
