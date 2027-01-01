/**
 * @file   src/react/ownHeld.ts
 * @brief  "Held": the mark the kit sets on the viewer's own row while it is held at the head or the foot of whatever
 *         scrolls it (v0.68.0, K292, KF-18; the scroller read for the row since K302, KF-26).
 *
 * Responsibility: `watchOwnHeld(box)` sets `data-sk-own-held` (`top` or `foot`, the edge) on every own row
 *                 (`[data-sk-own]`) of the scroll box while that row is stuck at an edge of its scroller (the row's
 *                 `position: sticky` holds it there because its own place lies past the edge), and takes it off when the
 *                 row is at its own place. The scroller is the one the row's sticky position is held against: the
 *                 nearest ancestor from the box up that is not `overflow: visible` (the box itself, the docked main, a
 *                 game's own scrolling container), else the page. A box the phone's every-row rule opens
 *                 (`overflow: visible`) never scrolls, so what it holds is read from the scroller around it (KF-26).
 *                 ../../css/scroll-box.css draws the row's plate, the ground around it, as the row's own `box-shadow`
 *                 under that mark and only then: a row at its own place in the middle of a scrolling list covers
 *                 nothing. CSS cannot tell "stuck" for the row itself (a container query styles descendants only, and
 *                 a view timeline of a sticky element spans its containing block), so the kit reads it: the row's
 *                 rectangle against the scroller's inner edge plus the gap (`--sk-own-gap`), at every scroll (of any
 *                 scroller that holds the box), resize and change of the box's rows. The gap itself is the full one, not
 *                 the one the held number has reached, so the mark does not lag a frame behind the box's scroll-driven
 *                 animation. Where the scroller is not the box, the box's scroll-driven numbers (`--sk-own-held-top`
 *                 and `--sk-own-held-foot`) are 0 for ever, so the kit sets them on the row itself, 1 at the edge it is
 *                 held at, and the row's gap and plate follow the mark. A table row has its plate as any row.
 *                 It also gives a held row its corner (`--sk-own-corner`, the largest of its four computed roundings in
 *                 px, never more than half its shorter side): the plate's four corner shadows are the row's shape
 *                 shrunk by it, which has no rounding left, and cover the square corners of the row plus its gap that
 *                 the ring of a rounded row leaves bare (K303, KF-27). CSS cannot read a radius.
 *                 Since K365 it also marks the rows that a row held at the foot leaves cut (`data-sk-own-cut`: the previous
 *                 siblings that cross the line of its top less the band, or lie under it, down to the first that is whole;
 *                 the stylesheet draws them out, so only whole rows stand above the row and the band covers no text) and
 *                 gives the box the width of its scrollbar (`--sk-scrollbar`, which the foot shadow's right edge leaves
 *                 free: the rows stop at the client edge, and the shadow stood as a grey block in the strip beside the row).
 *                 One watcher per box, whoever asks (./ScrollBox, ./useScrollTabStop): it is counted and goes with the
 *                 last of them.
 * Used by:       ./ScrollBox, ./useScrollTabStop
 * Source:        new in the kit (K292).
 */
export declare function markOwnHeld(box: HTMLElement): void;
export declare function watchOwnHeld(box: HTMLElement): () => void;
