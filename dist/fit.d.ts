/**
 * @file   src/fit.ts
 * @brief  Fitting a screen to the space it has: its scale `--fit`, and the games' floors.
 *
 * Responsibility: a screen (its root) names its fixed parts (`[data-sk-fit-fixed]`, else all its
 *                 children); text only for screen readers is no part and hides nothing (since
 *                 v0.42.0). The space they have is the nearest box that clips or scrolls, or
 *                 the root's own box (`self`). `settle` finds the largest scale ≤ 1 at which the
 *                 fixed parts fit, never below the game's scale floor. It sets it on the root as
 *                 the CSS custom property `--fit`, which the screen's sizes multiply, each with
 *                 its own readable floor (../css/fit.css), and as `data-sk-fit-scale` for tests.
 *                 Where there is room the scale is 1 and the screen looks as without it.
 *                 `watchFit` fits again when the box's size or the visual viewport changes, and,
 *                 when asked (`afterFonts`, since v0.12.0), once web fonts have loaded, in the
 *                 next frame, never inside the observer's own delivery, so nothing loops.
 *                 `FIT_FLOORS` holds each game's floors: one set for every game, with no value of a
 *                 game's own (the owner, 2026-11-30, DECISIONS K14); the lookup by game stays, so
 *                 callers need no change. tests/fit-floors.test.ts keeps the entries equal and
 *                 ../css/fit.css equal to them. `MIN_POINTER_TARGET` is the 24 px every pointer
 *                 target keeps in every game (WCAG 2.5.8, K33).
 * Source:         seasonal-mini-games apps/web/src/round/useFit.ts at 866df03 (O111: `nextScale`,
 *                 `settle`, the measuring, the effect's watching, without React; its scale floor
 *                 and 24/22 px); the 14 px and 44 px from seasonal-bingo-royale
 *                 apps/web/src/minTextSize.test.ts at a43209a.
 * Spec:           Mini Games DECISIONS O111; Bingo docs/concepts/fit-audit.md; kit DECISIONS K14
 */
export type FitGame = 'mini-games' | 'bingo' | 'seasonal-party' | 'cases';
export declare const MIN_POINTER_TARGET = 24;
export interface FitFloors {
    readonly scale: number;
    readonly text: number;
    readonly display: number;
    readonly row: number;
    readonly target: number;
    readonly badge: number;
}
export declare const FIT_FLOORS: Readonly<Record<FitGame, FitFloors>>;
export declare function nextScale(current: number, used: number, room: number, floor: number): number;
export declare function boxOf(root: HTMLElement): HTMLElement;
export declare function settle(root: HTMLElement, box: HTMLElement, floor: number): number;
export interface FitOptions {
    readonly afterFonts?: boolean;
}
export declare function watchFit(root: HTMLElement, game: FitGame, self?: boolean, options?: FitOptions): () => void;
