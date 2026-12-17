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
 *                 Since v0.64.0 content that grows past its box while the box keeps its size (a later
 *                 badge, a longer name, another digit; Bingo D) is such a change too, by the same
 *                 rules.
 *                 A fitting runs in the next frame, never inside a size observer's own delivery, with one
 *                 exception that is no delivery: after a change of the page's content that gave the box a
 *                 new size, it runs at once (`mutated`, since v0.63.0, BACKLOG 155), before the browser
 *                 paints, so a box that shrinks because a part appeared beside it is never shown with the
 *                 screen over it. The next frame came too late: the over screen stayed painted for as long
 *                 as the fitting took.
 *                 Since v0.64.0 (BACKLOG 161) a fitting for a reason from outside is followed by one more
 *                 look a moment later: a game renders its new layout a task after a resize, and content
 *                 that became smaller in a box of the same size is no notification at all, so the scale
 *                 found for the old layout stayed. A look that finds nothing smaller writes nothing
 *                 (./fitMemory).
 * Source:         new in the kit (K168, Bingo §27), moved out of ./fit `watchFit`.
 */
export declare const AGAIN_MS = 300;
export interface Follow {
    readonly fit: () => void;
    readonly reason: () => void;
    readonly own: () => void;
    readonly resized: () => void;
    readonly mutated: () => void;
    readonly viewport: () => void;
    readonly cancel: () => void;
}
export declare function follow(box: HTMLElement, run: () => void, over: () => number): Follow;
