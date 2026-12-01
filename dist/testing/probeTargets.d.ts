/**
 * @file   src/testing/probeTargets.ts
 * @brief  The probe's rule for small controls, and the one place a smaller one passes.
 *
 * Responsibility: `smallTargets` is a control under the least size (a link in running text is
 *                 exempt; a checkbox or radio in a label is measured by the label). Since v0.44.0
 *                 one only partly seen, at the edge of its scrolling box or the window
 *                 (`partlySeen`), is not judged in that look. `denseEnough`:
 *                 a link or, since v0.39.0, a button in a dense list (`.sk-dense-list`, K112,
 *                 K117) passes at 24 px with 4 px clear of every other control seen at the same
 *                 time, and nowhere else. A control hidden
 *                 or scrolled out of view is no neighbour (since v0.39.0), nor is one past the
 *                 window's edge from it. A small control in a dense list whose stylesheet is not
 *                 loaded says so (`missingStyle`). `declared` (since v0.42.0): a control a game
 *                 names by selector (./probe `intendedTargets`) passes at 24 px, never under
 *                 (K33).
 *                 Like ./probeBase they are put into the page as source text.
 * Depends on:     ./probeBase
 * Source:         ./probeRules, moved here (v0.39.0); the neighbours' fix from Bingo Royale's
 *                 report on v0.38.0.
 */
import type { Base } from './probeBase.js';
export declare function seenTogether(b: Base, one: Element, other: Element): boolean;
export declare function denseEnough(b: Base, el: Element, r: DOMRect): boolean;
export declare function missingStyle(el: Element): string;
export declare function declared(el: Element, target: Element, r: DOMRect, meant: readonly string[]): boolean;
export declare function partlySeen(b: Base, el: Element, r: DOMRect): boolean;
export declare function smallTargets(b: Base, least: number, meant?: readonly string[]): string[];
export declare const TARGETS: {
    seenTogether: typeof seenTogether;
    denseEnough: typeof denseEnough;
    missingStyle: typeof missingStyle;
    declared: typeof declared;
    partlySeen: typeof partlySeen;
    smallTargets: typeof smallTargets;
};
export type Targets = typeof TARGETS;
