/**
 * @file   src/testing/sweepLines.ts
 * @brief  The probe's answer as the sweep's report lines.
 *
 * Responsibility: `linesOf(seen)` words each finding of ./probe as one line, "kind: what": the page that scrolls
 *                 sideways, text outside the window or cut, small and overlapping controls, a clipped fitted
 *                 root, a screen that scrolls where it should fit, fixed parts over one another and content in a box with no height (since v0.60.3),
 *                 a part over text or a control, a panel with nothing in it and a row shown twice (since v0.64.0),
 *                 text outside the size tokens, and what still moved when the probe measured (since v0.60.3).
 *                 Used by ./sweep.
 * Source:         moved out of ./sweep (v0.60.3).
 */
import type { Probe } from './probe.js';

export function linesOf(seen: Probe): string[] {
  const named = (l: string, list: readonly string[]): string[] => list.map((i) => `${l}: ${i}`);
  return [
    ...(seen.hScroll ? ['the page scrolls sideways'] : []),
    ...named('outside the window', seen.outside),
    ...named('cut text', seen.cut),
    ...named('small control', seen.smallTargets),
    ...named('overlapping control', seen.overlaps),
    ...named('clipped fitted root', seen.clippedFits),
    ...named('fitted screen scrolls in a window it should fit', seen.fitScrolls),
    ...named('fixed parts over one another', seen.fixedOverlaps),
    ...named('content in a collapsed box', seen.collapsedFits),
    ...named('content under the sign', seen.signOverlaps),
    ...named('a box whose height depends on the sign', seen.signJumps),
    ...named('the sign’s words outside their strip', seen.signWords),
    ...named('a part over text or a control', seen.coveredParts),
    ...named('a panel with nothing in it', seen.emptyPanels),
    ...named('the same row twice', seen.twinRows),
    ...named('a block under its minimum space', seen.shortBlocks),
    ...named('text size outside the tokens', seen.textSizes),
    ...seen.moving,
  ];
}
