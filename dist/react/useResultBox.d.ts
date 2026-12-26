/**
 * @file   src/react/useResultBox.ts
 * @brief  React hook: the result's first part is as high as the box it scrolls in (v0.52.1, K138).
 *
 * Responsibility: put on the first part (a ref callback), it finds the nearest ancestor that
 *                 scrolls vertically (`overflow-y` auto or scroll; the page itself is none) at any
 *                 depth, with any landmark between (a game's own `<main>`), and sets
 *                 `--sk-result-box` on the first part: that box's client height less where the
 *                 first part starts in it (a bar above it, padding), the box's bottom padding and,
 *                 since v0.64.0, what the part's wrappers add under it and the "More below" strip
 *                 where something follows the part.
 *                 css/frames.css uses it as the first part's height. Before the measure, without
 *                 script, in the page, or where no height can be taken, the property is absent and
 *                 the CSS keeps `100dvh - var(--sk-result-top)` as before. It measures again when
 *                 the box, the first part or anything in the box changes size, class or style.
 *                 A box as tall as the window or taller, or one whose height follows its content
 *                 (it would grow with the first part, without end), is no measure: the property
 *                 goes and the hook stops looking at that box. It sets the property only when the
 *                 value differs. Since v0.64.2 it also marks the part `data-sk-reveal-whole` where the
 *                 reveal is to show whole: its least heights alone are over that box, or, since v0.64.4,
 *                 the page goes on under it and the reveal is higher than its share (./resultFloors); its value
 *                 is `after` where the placings then stand before the reveal (v0.64.5, K138). It also sets the part's least
 *                 height as `--sk-first-min` (K186), in the page too, which css/frames.css takes as
 *                 `min-height`: Firefox sizes `min-content` on the grid to the head alone. Reused: the ResizeObserver and MutationObserver pair and the
 *                 ref-callback form of ./useScrollTabStop and ./useLeastRows.
 *
 *                 Why it is not folded into the fit (./useFitScale, ../fit; looked at for K261, follow-on h):
 *                 the fit chooses a scale for a root the kit marks, from the room that root has. This hook
 *                 gives a height to the first part, from the room of a box that is the game's own and that
 *                 the kit does not mark, so the fit has no root there and no room to read. Three things stop
 *                 it: (1) the box has to be found (the nearest ancestor that scrolls, any landmark between),
 *                 and in CSS alone only a box that is a size container (`container-type: size`) gives its
 *                 height to its children, which would change every game's layout; (2) the part's least
 *                 height (`--sk-first-min`, ./resultFloors) must be a measured px value, as Firefox sizes
 *                 `min-content` on the grid to the head alone; (3) the reveal's "whole" mark depends on both.
 *                 Where the frame is `fitted` the fit still scales what is inside the part, so the two do
 *                 not size the same thing: this one the part's height, the fit its content's scale.
 * Source:         new in the kit; Seasonal Mini Games sweep run 47226553425 and Seasonal Cases
 *                 SC-N23 (2026-12-04).
 */
import { type RefCallback } from 'react';
export declare function useResultBox(): RefCallback<HTMLElement>;
