/**
 * @file   src/fit.ts
 * @brief  Fitting a screen to the space it has: its scale `--fit`, and the games' floors.
 *
 * Responsibility: a screen (its root) names its fixed parts (`[data-sk-fit-fixed]`, else all its
 *                 children; ./fitMeasure measures them on both axes, the tighter deciding, since
 *                 v0.58.0). The space they have is the nearest box that clips or scrolls, or the
 *                 root's own box (`self`). `settle` finds the largest scale at which the fixed
 *                 parts fit: below 1 never under the game's scale floor, and since v0.58.0 above 1
 *                 up to the ceiling, 1.5 for every game (`grow`, on by default; `grow: false` keeps
 *                 the scale at 1 at most). It sets it on the root as the CSS custom property
 *                 `--fit`, which the screen's sizes multiply, each with its own readable floor and,
 *                 above 1, its cap (../css/fit.css), and as `data-sk-fit-scale` for tests. A fit
 *                 changes only what the screen's sizes multiply by `--fit`: never the root font, a
 *                 pointer target (44 px at every scale) or a size a game wrote in px.
 *                 `watchFit` fits again when the box's size or the visual viewport changes, and,
 *                 when asked (`afterFonts`, since v0.12.0), once web fonts have loaded, in the
 *                 next frame, never inside the observer's own delivery, so nothing loops; a new size
 *                 that came with a change of the page's content is fitted before the paint (since
 *                 v0.63.0, ./fitFollow). Since v0.64.0 (K180) a fitting starts at the last one's scale
 *                 and writes nothing where that still holds (./fitMemory), and content that grows in a
 *                 box of the same size fits again (a new digit too). Since v0.66.4 it also fits again when
 *                 a style or link element is added, taken away or rewritten, and on the document's
 *                 `sk-refit` event, which a rule edited through the CSS object model needs.
 *                 Since v0.60.0 (K168) a fit is never one pixel over its box (1 px is kept back,
 *                 ./fitMeasure `ROUNDING_PX`), it fits again on every notification of ./viewMarks
 *                 (load, resize, `sk-root-font`, a change of the root font size), it marks the root
 *                 `data-sk-fit="fit"` or, at its floor and still over, `"scroll"` (./fitScroll: the
 *                 box scrolls as a whole), and it publishes its scale for the bars beside it
 *                 (./fitPage).
 *                 Since v0.60.2 the search itself (`settle`, `nextScale`) is ./fitSettle, whose result is
 *                 the largest scale of a fixed grid, and when a notification asks for a new fitting
 *                 (and how often the fit's own echoes may) is ./fitFollow; both are exported from here.
 *                 `FIT_FLOORS` holds each game's floors and ceiling: one set for every game, with no
 *                 value of a game's own (the owner, 2026-11-30, DECISIONS K14); the lookup by game
 *                 stays, so callers need no change. tests/fit-floors.test.ts keeps the entries equal and
 *                 ../css/fit.css equal to them. `MIN_POINTER_TARGET` is the 24 px every pointer
 *                 target keeps in every game (WCAG 2.5.8, K33).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`, the measuring, the effect's watching, without React; its scale floor
 *                 and 24/22 px); the 14 px and 44 px from seasonal-bingo-royale
 *                 apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */
export { nextScale, settle } from './fitSettle.js';
export type FitGame = 'mini-games' | 'bingo' | 'seasonal-party' | 'cases';
export declare const MIN_POINTER_TARGET = 24;
export interface FitFloors {
    readonly scale: number;
    readonly ceiling: number;
    readonly text: number;
    readonly display: number;
    readonly row: number;
    readonly target: number;
    readonly badge: number;
}
export declare const FIT_FLOORS: Readonly<Record<FitGame, FitFloors>>;
export declare function boxOf(root: HTMLElement): HTMLElement;
export interface FitOptions {
    readonly afterFonts?: boolean;
    readonly grow?: boolean;
}
export declare function watchFit(root: HTMLElement, game: FitGame, self?: boolean, options?: FitOptions): () => void;
