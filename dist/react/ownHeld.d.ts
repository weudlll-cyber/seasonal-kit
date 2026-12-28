/**
 * @file   src/react/ownHeld.ts
 * @brief  "Held": the mark the kit sets on the viewer's own row while it is held at the head or the foot of its box
 *         (v0.68.0, K292, KF-18).
 *
 * Responsibility: `watchOwnHeld(box)` sets `data-sk-own-held` (`top` or `foot`, the edge) on every own row
 *                 (`[data-sk-own]`) of the scroll box while that row is stuck at the box's top or bottom edge (the row's `position: sticky` holds it there
 *                 because its own place lies past the edge), and takes it off when the row is at its own place.
 *                 ../../css/scroll-box.css draws the row's plate, the ground around it, as the row's own `box-shadow`
 *                 under that mark and only then: a row at its own place in the middle of a scrolling list covers
 *                 nothing. CSS cannot tell "stuck" for the row itself (a container query styles descendants only, and
 *                 a view timeline of a sticky element spans its containing block), so the kit reads it: the row's
 *                 rectangle against the box's inner edge plus the gap (`--sk-own-gap`), at every scroll, resize and
 *                 change of the box's rows. The gap itself is the full one, not the one the held number has reached,
 *                 so the mark does not lag a frame behind the box's scroll-driven animation. A table row is no plate.
 *                 One watcher per box, whoever asks (./ScrollBox, ./useScrollTabStop): it is counted and goes with the
 *                 last of them.
 * Used by:       ./ScrollBox, ./useScrollTabStop
 * Source:        new in the kit (K292).
 */
export declare function markOwnHeld(box: HTMLElement): void;
export declare function watchOwnHeld(box: HTMLElement): () => void;
