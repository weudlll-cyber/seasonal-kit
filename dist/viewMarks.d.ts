/**
 * @file   src/viewMarks.ts
 * @brief  The kit's one decision for every shared switch point: from the window's size and the
 *         root font size, marked on `<html>`, so script and CSS never disagree (K167).
 *
 * Responsibility: `readView(width, height, rootPx)` is the pure decision. Every switch point is a
 *                 size in root-font steps (rem): the px value at a 16 px root font divided by 16, so
 *                 900 px is 56.25 rem. The window's size is divided by the root font's, so a very
 *                 large browser font setting reflows the layout (WCAG 1.4.10), and so does a root
 *                 font set on the page, as the sweep and sk-compare set it (`sk-root-font`): a media
 *                 query in em would follow the first only.
 *
 *                 Why script marks and not CSS media queries (looked at again for K261, follow-on g):
 *                 a media query's rem is the browser's initial font size, never the root font a page
 *                 sets (`html { font-size }`), and a page can set it, so the queries would disagree
 *                 with the script that fits the screen by exactly that size. And
 *                 the script needs the same decision (`useDockView`, the fit's refit on a change, the
 *                 px-counting code below), so one function marks the page and CSS reads the marks:
 *                 two decisions, one in CSS and one in script, are what K167 ended. It is not only for
 *                 the tests: they set the page's root font because a page can.
 *
 *                 `watchView(listener)` marks `<html>` on
 *                 start, on `resize` and on `sk-root-font`, and tells its listener, while anyone
 *                 watches (a count, as the kit's components do through `useViewMarks`). The marks
 *                 (a mark with no value is on, absent is off):
 *                 - `data-sk-view="desktop|phone"`: phone under 56.25 rem wide or in portrait (since
 *                   v0.58.0, the phone layout of css/shell.css, css/bar.css, css/dock.css);
 *                 - `data-sk-under-640`, `-600`, `-400`, `-360`: the phone's width steps, at most
 *                   40, at most 37.5, at most 25, under 22.5 rem wide (css/shell.css, header.css,
 *                   ball.css, bar.css);
 *                 - `data-sk-two-columns`: from 56.25 rem wide, portrait or not (the result's two
 *                   columns, css/frames.css);
 *                 - `data-sk-signed-in-as`: from 100 rem wide ("Signed in as", css/header-account.css);
 *                 - `data-sk-low-strip`: under 47.5 rem high (the low strip and the call slot with it,
 *                   css/dock.css, css/call.css);
 *                 - `data-sk-low-sheet`: at most 40 rem high (the phone's open chat, css/dock.css).
 *                 Since v0.60.0 a change of the root font size by the browser's setting, which fires
 *                 neither, is heard too, through a 1 rem gauge box a ResizeObserver watches (K168), so
 *                 the fit (./fit `watchFit`) fits again without a resize.
 *                 `viewHeightPx()` and `viewWidthPx()` give the window's size in px at a 16 px root
 *                 font, for the code that still counts px (`callSlot`, `dockStripHeight`, `foldBelow`).
 * Source:         new in the kit (owner decision of 2026-12-09, K167; Seasonal Bingo Royale's sweep
 *                 48378286077). The desktop/phone choice is `useDockView`'s of v0.58.0 (./react/dockSight).
 */
export type DockView = 'desktop' | 'phone';
export declare const SWITCH_REM: {
    readonly phoneWidth: 56.25;
    readonly step640: 40;
    readonly step600: 37.5;
    readonly step400: 25;
    readonly step360: 22.5;
    readonly signedInAs: 100;
    readonly lowStrip: 47.5;
    readonly lowSheet: 40;
};
export interface ViewReading {
    readonly view: DockView;
    readonly marks: Readonly<Record<string, boolean>>;
}
export declare function rootFontPx(): number;
export declare function readView(width: number, height: number, rootPx: number): ViewReading;
export declare const viewWidthPx: () => number;
export declare const viewHeightPx: () => number;
type Listener = (view: DockView, changed: boolean) => void;
export declare function watchView(listener?: Listener): () => void;
export declare const viewNow: () => DockView;
export {};
