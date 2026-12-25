/**
 * @file   src/testing/probe.ts
 * @brief  One in-page measurement of a screen: overflow, cut text, small and overlapping
 *         controls, a fitted root whose content does not fit it, text of a size of its own.
 *
 * Responsibility: `probe(page)` runs in the browser and returns what is wrong with the screen as
 *                 it is now (an overlap declared in `meant`, with a decision number, is not wrong;
 *                 one without a number is refused, since v0.39.0):
 *                 - `hScroll`: the page scrolls sideways;
 *                 - `outside`: the outermost boxes reaching past the window's sides, and (since
 *                   v0.36.0) past its top, or past its bottom where nothing scrolls to them;
 *                 - `cut`: visible text an ancestor's `overflow: hidden` or `clip` cuts (an
 *                   ellipsis on purpose is no cut, since v0.60.6; ./probeRules `endsInEllipsis`);
 *                 - `smallTargets`: a control (link, button, field, summary, button role) under
 *                   `targetPx` (44) in either direction. A link inside running text is exempt, as
 *                   WCAG 2.5.8 exempts it; a checkbox or radio in a label is measured by the
 *                   label; one a game declares in `intendedTargets`, with its decision's number,
 *                   passes at 24 px or more (since v0.42.0); a link or button in a `.sk-dense-list` passes at 24 px with room around it
 *                   (since v0.36.0, K112); one only partly seen at the edge of its scrolling box or
 *                   the window is judged in a look where it is whole (since v0.44.0);
 *                 - `overlaps` (since v0.36.0): a control lying over or under a part beside it;
 *                 - `clippedFits`: a fitted root (`[data-sk-fit-scale]`, ../fit.ts) with a part
 *                   outside its padding box, where it is cut: even at its floor it does not fit
 *                   (a root that scrolls hides nothing, since v0.36.0). The tallest letters of a
 *                   first line may stand above its line box by the font's ascent there, where the
 *                   line height is smaller than the font (since v0.42.0). SVG content counts by what
 *                   is drawn (since v0.60.6: a shape's own box through its transform, a group none);
 *                 - `fitScrolls` (since v0.60.0, K168): a screen the fit marked `data-sk-fit="scroll"`
 *                   (../fitScroll.ts, the last resort at the scale floor) in a window of 1024x600 CSS
 *                   px or more, at the default root font, in the desktop layout: there it must fit;
 *                   a phone, a smaller window and a larger font may scroll;
 *                 - `fixedOverlaps` (since v0.60.3, K168): two fixed parts of a fitted root whose boxes
 *                   overlap by more than 1 px (./probeFixed);
 *                 - `signOverlaps`, `signJumps`, `signWords` (since v0.60.4, K170): a box's own content
 *                   that lies under its "More below" sign's strip (an overlay from outside is not, since
 *                   v0.63.0), a box whose outer height changes when the sign's marks flip, and words that
 *                   lie outside the box's bottom strip or outside what of the box shows (./probeSign);
 *                   the probe scrolls nothing (since v0.63.0);
 *                 - `coveredParts`, `emptyPanels`, `twinRows` (since v0.64.0): an opaque part lying over
 *                   text or a control, a panel with a heading and controls but nothing in it, a list row
 *                   shown twice (./probeCover);
 *                 - `shortBlocks` (K262): a base block (`data-sk-block`) with less space than its minimum in
 *                   the HANDBOOK table, or one that does not fill what it must (./probeBlocks);
 *                 - `moving` (since v0.60.3): set by `probe` itself, which waits up to 2 s for every
 *                   animation and transition that ends before it measures (a list gliding to new places
 *                   is not overlapping), and says so here where something still ran;
 *                 - `textSizes` (since v0.41.0): visible text in none of the four `--sk-font-size-`
 *                   tokens (./probeText), apart from the components a game declares in
 *                   `intendedTextSizes`, each with its decision's number (since v0.42.0).
 *                 Hidden elements and text only for screen readers (a 1 px box) are left out. A
 *                 finding about an element of which nothing is in the window and unclipped ends
 *                 with " (not visible)" (since v0.39.0).
 *                 `wholeCount(page, selector)` (since v0.38.0) counts the elements wholly in
 *                 sight, for the sweep's floors (./sweepFloors); with `leading` (since v0.41.0)
 *                 only the first ones, up to the first that is not.
 *                 The in-page functions (./probeBase, ./probeRules, ./probeTargets, ./probeText
 *                 and those below) are put into the page as source text and call each other by name.
 * Depends on:     ./decision, ./probeBase, ./probeBlocks, ./probeClipped, ./probeCover, ./probeFixed, ./probeRules, ./probeSign, ./probeWhole,
 *                 ./probeTargets, ./probeText, ./sweepMotion;
 *                 @playwright/test (types)
 * Source:         seasonal-bingo-royale e2e/acceptance/fitProbe.ts at 8d20904 (`clipsOf`,
 *                 `readable`, the text fragments, `cutText`, `wideBoxes`, the injection).
 *                 Generalised: touch targets and fitted roots added; its text floor and card
 *                 cells stay in the game.
 */
import type { Page } from '@playwright/test';
import { type Base, type Steps } from './probeBase.js';
import { type Clipped } from './probeClipped.js';
import { type Blocks } from './probeBlocks.js';
import { type Cover } from './probeCover.js';
import { type Fixed } from './probeFixed.js';
import { type Sign } from './probeSign.js';
import { type Meant, type Rules } from './probeRules.js';
import { type Targets } from './probeTargets.js';
import { type Text } from './probeText.js';
import { type Whole } from './probeWhole.js';
import { type IntendedMotion } from './sweepMotion.js';
export interface Probe {
    readonly hScroll: boolean;
    readonly outside: readonly string[];
    readonly cut: readonly string[];
    readonly smallTargets: readonly string[];
    readonly overlaps: readonly string[];
    readonly clippedFits: readonly string[];
    readonly fitScrolls: readonly string[];
    readonly fixedOverlaps: readonly string[];
    readonly collapsedFits: readonly string[];
    readonly signOverlaps: readonly string[];
    readonly signJumps: readonly string[];
    readonly signWords: readonly string[];
    readonly coveredParts: readonly string[];
    readonly emptyPanels: readonly string[];
    readonly twinRows: readonly string[];
    readonly shortBlocks: readonly string[];
    readonly moving: readonly string[];
    readonly textSizes: readonly string[];
}
export type Found = Omit<Probe, 'moving'>;
export type Checks = {
    readonly [Name in keyof Found]: () => Found[Name] | Steps<Found[Name]>;
};
type InPage = Rules & Targets & Text & Fixed & Sign & Clipped & Cover & Whole & Blocks;
export interface IntendedOverlap extends Meant {
    readonly decision: string;
}
export interface IntendedPart {
    readonly selector: string;
    readonly decision: string;
}
export interface ProbeDeclarations {
    readonly intendedTextSizes?: readonly IntendedPart[];
    readonly intendedTargets?: readonly IntendedPart[];
    readonly intendedMotion?: readonly IntendedMotion[];
}
export interface Declared extends ProbeDeclarations {
    readonly overlaps?: readonly Meant[];
}
export declare function finished<T>(value: T | Steps<T>): T;
export declare function checksOf(targetPx: number, b: Base, r: InPage, declared: Declared): Checks;
export declare function runProbe(targetPx: number, b?: Base, r?: InPage, declared?: Declared): Found;
export declare function inPage(call: string): string;
export declare function declaredText(meant: readonly IntendedOverlap[], declared: ProbeDeclarations): string;
export declare function probe(page: Page, targetPx?: number, meant?: readonly IntendedOverlap[], declared?: ProbeDeclarations): Promise<Probe>;
export declare function wholeCount(page: Page, selector: string, leading?: boolean): Promise<number>;
export {};
