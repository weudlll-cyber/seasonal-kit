/**
 * @file   src/fitFollow.ts
 * @brief  When a fit fits again: what a notification asks for, and the bound on the fit's own echoes.
 *
 * Responsibility: `follow(box, run)` keeps what ./fit `watchFit` needs to decide whether a
 *                 notification is a reason to fit (`run`) again: the box's size as the last fitting
 *                 left it, when that was, and whether a reason from outside (the window, a font, the
 *                 view, the visual viewport) came since. A new size of the box that follows a fitting
 *                 with nothing outside it to explain it is the fitting's own doing: the scale changed
 *                 what sizes the box (a docked box under bars that grow, a console that reads the
 *                 screen's size). The size the fitting itself left is noted, so it is not a reason,
 *                 and a size that still follows within a second of it, with no reason from outside, fits
 *                 again at most three times in a row. A reason from outside, or a size that comes
 *                 later, starts the count again (since v0.60.2, K168: a box that answers the scale with
 *                 a new size every time ran a fit for 30 minutes at full CPU in Bingo's host console).
 *                 Every fitting runs in the next frame, never inside an observer's own delivery.
 * Source:         new in the kit (K168, Bingo §27), moved out of ./fit `watchFit`.
 */
export interface Follow {
    readonly fit: () => void;
    readonly reason: () => void;
    readonly resized: () => void;
    readonly viewport: () => void;
    readonly cancel: () => void;
}
export declare function follow(box: HTMLElement, run: () => void): Follow;
