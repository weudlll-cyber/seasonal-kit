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
export declare function linesOf(seen: Probe): string[];
