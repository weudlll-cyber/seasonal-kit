/**
 * @file   src/fitClip.ts
 * @brief  How far a fixed part stands past the box that clips or scrolls it between the part and the fit's box (v0.66.7, K203).
 *
 * Responsibility: `clippedBy(part, bottom, box)` is the px a part (read to `bottom`, a viewport y) reaches
 *                 below the inner edge of the highest-ending box above it, up to the fit's box, that scrolls or clips
 *                 (`overflow-y` other than visible, or paint containment); 0 where it ends within it or
 *                 nothing above it does. The fit compares the parts with the fit's box, but such a box in
 *                 between is the part's real room: Mini Games' result grid scrolls by design and is 2 px lower than
 *                 the box, the "Match standings" panel in it ended 1.6 px below the grid's edge, lost its corners
 *                 and was read as fitting (seasonal-target-next-round at 1280 x 630: 0.95 where 0.9 fits). The
 *                 reading counts the px as used (./fitMeasure `reachOf`), so no part is judged by a room it
 *                 is not in. Less than a pixel is rounding (a client height is whole px). A box that only
 *                 scrolls by design is still no excuse at a scale above the floor: at the floor the fit ends
 *                 anyway. No game's names or classes are read.
 * Depends on:     ./fitParts
 * Used by:        ./fitMeasure
 * Source:         new in the kit (v0.66.7, K203; BACKLOG 179, found in Mini Games' seasonal-target-next-round).
 */
import { HIDDEN_OVER_PX, paintClipped, visuallyHidden } from './fitParts.js';

// Whether a box cuts what lies past its edge for good: it does not scroll (overflow hidden or clip, or paint
// containment).
const cuts = (a: Element): boolean =>
  /hidden|clip/.test(getComputedStyle(a).overflowY) || paintClipped(a);

// With `forGood` (v0.66.11, K207) only a box that cuts for good counts, not one that scrolls and shows the rest.
export function clippedBy(part: Element, bottom: number, box: Element, forGood = false): number {
  let most = 0;
  for (let a = part.parentElement; a !== null && a !== box; a = a.parentElement) {
    if (visuallyHidden(a) || (getComputedStyle(a).overflowY === 'visible' && !paintClipped(a))) {
      continue;
    }
    if (forGood && !cuts(a)) continue;
    // The inner edge of the box in the content's own coordinates: what was scrolled away is still below.
    const edge = a.getBoundingClientRect().top + a.clientTop + a.clientHeight;
    most = Math.max(most, bottom + a.scrollTop - edge);
  }
  return most > HIDDEN_OVER_PX ? most : 0;
}
