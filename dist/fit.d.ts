/**
 * @file   src/fit.ts
 * @brief  Fitting a screen to the space it has: its scale `--fit`, and the games' floors (prototype "simple fit").
 *
 * Responsibility: a screen (its root) names its fixed parts (`[data-sk-fit-fixed]`, else all its children; ./fitMeasure
 *                 measures them on both axes, the tighter deciding). The space they have is the nearest box that clips
 *                 or scrolls, or the root's own box (`self`). `settle` (./fitSettle) finds the largest scale at which
 *                 the screen fits: below 1 never under the floor, above 1 up to the ceiling (`grow`, on by default).
 *                 It sets it on the root as the CSS custom property `--fit`, which the screen's sizes multiply, each
 *                 with its own readable floor and, above 1, its cap (../css/fit.css), and as `data-sk-fit-scale`.
 *                 A fit changes only what the screen's sizes multiply by `--fit`: never the root font, a pointer
 *                 target (44 px at every scale) or a size a game wrote in px.
 *                 `watchFit` fits once before the first paint and again, in the next frame, when the box's size, the
 *                 page's content, the visual viewport, the style sheets, the root font size or the fonts change, and
 *                 on the document's `sk-refit` event. A size the fitting itself gave the box is no reason to fit
 *                 again: the box's size is noted as the fitting leaves it. The root carries `data-sk-fit-pending`
 *                 (./refit `FIT_PENDING`, K281) from the call for a fitting until the last fitting of the chain has
 *                 run: the one signal that a fit has settled, which the testing tools wait for.
 *                 `FLOORS` holds the floors and the ceiling: one set for every game (K14).
 *                 tests/fit-floors.test.ts keeps ../css/fit.css equal to it.
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`, `settle`, the
 *                 measuring, the effect's watching, without React; its scale floor and 24/22 px); the 14 px and
 *                 44 px from seasonal-bingo-royale apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */
export declare const FLOORS: {
    scale: number;
    ceiling: number;
    text: number;
    display: number;
    row: number;
    target: number;
    badge: number;
};
export declare function boxOf(root: HTMLElement): HTMLElement;
export interface FitOptions {
    readonly grow?: boolean;
}
export declare function watchFit(root: HTMLElement, self?: boolean, options?: FitOptions): () => void;
