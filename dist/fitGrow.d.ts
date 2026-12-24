/**
 * @file   src/fitGrow.ts
 * @brief  A fitted root that is a row of a grid keeps the height its content needs in the phone view
 *         (K168, v0.60.3).
 *
 * Responsibility: `growGrid(root, box)` marks the root's parent `data-sk-fit-grow` where the page is the
 *                 phone view (`<html data-sk-view="phone">`, ./viewMarks: at a large root font a desktop
 *                 window is one, K167), the parent is a grid and it is not the box the root must fit.
 *                 ../css/fit.css then lets that grid be as high as its rows want. A grid of the page's height gives a row of `minmax(0, max-content)` what is
 *                 left after the rows that have a floor, which can be nothing: the root was 0 px high
 *                 and its content (463 to 519 px at the floor) lay over the rows below it and the
 *                 docked chat (Mini Games, round 16). Its minimum height cannot help: a row with a fixed
 *                 minimum of 0 is not grown by its item. Now the row takes its content, nothing lies
 *                 over anything and the page (the box, which scrolls in the phone view) scrolls.
 *                 Called by ./fitSettle at the start of each fitting, so a change of view takes or
 *                 gives the mark back; `releaseGrid(root)` takes it off when the fit stops.
 * Source:         new in the kit (Mini Games' round 16, kit finding 2; owner brief of 2026-12-11).
 */
export declare function releaseGrid(root: HTMLElement): void;
export declare function growGrid(root: HTMLElement, box: HTMLElement): void;
