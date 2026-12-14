import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/ResultFrame.tsx
 * @brief  The frame "the result": a first part one screen high, filled by the game, and what
 *         follows below.
 *
 * Responsibility: the first part holds the headline (whole, however long), the game's lines
 *                 under it (the margin, the closest miss), its proof's disclosure beside them on
 *                 a desktop, the game's reveal taking the free height, and the game's placings
 *                 (Mini Games' table, Bingo's podium) beside the reveal on a desktop and under
 *                 it on a phone. Without a reveal (null or left out, since v0.15.0) no reveal box
 *                 is rendered and the first part is one column. `middle` (since v0.15.0) is a card
 *                 of its own between the first part and `more`, fixed in the fitting like the
 *                 first part (Mini Games' "Closest to winning"). `more` follows at its own
 *                 height (standings, team result). A game whose web fonts load late passes
 *                 `fit={{ afterFonts: true }}` (v0.18.0, as StartCard's, K48) to fit again once
 *                 they have loaded; it matters where the frame is `fitted`.
 *                 Both boxes say "More below" while more lies under their edge and show whole
 *                 list rows (since v0.64.0; ../scrollMore, ../wholeRows).
 *                 The reveal box scrolls where the screen is low; since v0.48.1 it is then a Tab
 *                 stop and a `role="region"` named by `revealLabel` (./useScrollTabStop). Where
 *                 the result is narrower than 42 rem on a desktop window (large text), head,
 *                 reveal and placings stand in one column and the placings box scrolls too, as
 *                 a Tab stop named "The placings" (since v0.49.2). Its least height is its first three rows as
 *                 they are, measured (./usePlacingsFloor, since v0.50.1, K138).
 *                 The first part is as high as the box the result scrolls in, found at any depth
 *                 (a game's own `<main>` between is fine; ./useResultBox, since v0.52.1).
 *                 Inside a docked screen (./DockedScreen) the frame fills the height above the
 *                 chat. `fitted` shrinks the first part with the screen's scale (`--fit`) where
 *                 it has not the room; off by default, so a result that does not fit scrolls as
 *                 today. A board game's reveal (`layout` board) keeps the part's full height.
 *                 `panel` (since v0.11.0, Bingo R4) makes it a panel inside a screen (a replay,
 *                 a notice, a host console): its headline a heading of the game's level instead
 *                 of the page's h1, no one-screen first part, and names broken only at their
 *                 own break points, never inside (../../css/frames.css). `dense` (since v0.33.0,
 *                 Bingo) is one card of small padding, the headline on one row with its lines
 *                 (../../css/frames-dense.css). `frameless` (since v0.54.0, K144) is the result
 *                 without the kit's card around its parts, for a game that runs without frames
 *                 (../../css/frames-frameless.css).
 * Source:         seasonal-mini-games apps/web/src/round/ResultScreen.tsx and result.css at
 *                 866df03 (the first part's grid; its proof, placings and standings stay in the
 *                 game); seasonal-bingo-royale apps/web/src/components/Podium.tsx and results.css
 *                 at a43209a, whose podium and rows are a game's placings slot; the panel from
 *                 its FinalPlacement.tsx and podium.css at 5c613c0. Built on
 *                 ./useFitScale.
 * Spec:           Mini Games DECISIONS T145, O111; kit DECISIONS K14
 */
import { useCallback } from 'react';
import { watchMore } from '../scrollMore.js';
import { watchWholeRows } from '../wholeRows.js';
import { useViewMarks } from './dockSight.js';
import { useFitScale } from './useFitScale.js';
import { useLongWords } from './useLongWords.js';
import { usePlacingsFloor } from './usePlacingsFloor.js';
import { useResultBox } from './useResultBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';
const HEADINGS = { 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' };
// The reveal box scrolls where it is low (css/frames.css): then it is a Tab stop and a named
// region, and is neither where its content fits (since v0.48.1, SC-N17). While more lies below
// its edge it says "More below" (since v0.64.0), as the placings box does.
function RevealBox(p) {
    const stop = useScrollTabStop(undefined, p.label ?? 'The reveal');
    const both = useCallback((box) => {
        if (box === null)
            return undefined;
        const stops = stop(box);
        // Deep: the game's one child keeps the box's height while what is in it grows.
        const unsigned = watchMore(box, undefined, true);
        // A list in the reveal (a grid of cases) shows whole rows; a picture is left as it is.
        const uncut = watchWholeRows(box, true);
        return () => {
            stops?.();
            unsigned();
            uncut();
        };
    }, [stop]);
    return (_jsx("div", { className: "sk-result-reveal sk-scroll-box", ref: both, children: p.children }));
}
// The placings box scrolls where the result is one column on a low screen (css/frames.css): then
// it is a Tab stop and a named region too (since v0.49.2).
function PlacingsBox(p) {
    const stop = useScrollTabStop(undefined, 'The placings');
    // Its least height is its first three rows as they are (since v0.50.1, K138).
    const floor = usePlacingsFloor(p.rows);
    // One ref for all, so React does not watch the box again at every render.
    const both = useCallback((box) => {
        if (box === null)
            return undefined;
        const stops = stop(box);
        const floors = floor(box);
        const unsigned = watchMore(box, undefined, true);
        const uncut = watchWholeRows(box, true);
        return () => {
            stops?.();
            floors?.();
            unsigned();
            uncut();
        };
    }, [stop, floor]);
    return (_jsx("div", { className: "sk-result-places sk-scroll-box", ref: both, children: p.children }));
}
// The frame's variants as the data attributes css/frames*.css keys on.
function variants(p, hasReveal) {
    return {
        'data-sk-layout': p.layout ?? 'list',
        'data-sk-variant': p.panel === undefined ? 'page' : 'panel',
        'data-sk-reveal': hasReveal ? undefined : 'none',
        'data-sk-density': p.dense === true ? 'dense' : undefined,
        'data-sk-frame': p.frameless === true ? 'none' : undefined,
    };
}
export function ResultFrame(p) {
    useViewMarks();
    // `self` stays false as before; only the game's options are added (T423, as StartCard).
    const fit = useFitScale(p.game, p.signature, false, p.fit);
    // The first part is as high as the box the result scrolls in (since v0.52.1, K138).
    const box = useResultBox();
    const words = useLongWords();
    const fitted = p.fitted === true;
    // The fit's ref where the frame is fitted, and the long-word watch: one function between renders.
    const root = useCallback((result) => {
        if (fitted)
            fit.current = result;
        return words(result);
    }, [fit, fitted, words]);
    // A page's headline is its h1; a panel's sits at the level the game gives it.
    const Heading = p.panel === undefined ? 'h1' : HEADINGS[p.panel.level];
    // No reveal to show: its box is not rendered, so the first part has no empty column.
    const hasReveal = p.reveal !== undefined && p.reveal !== null;
    return (_jsxs("section", { ref: root, className: "sk-result", ...variants(p, hasReveal), "data-testid": "result", children: [_jsxs("div", { className: "sk-result-first", ref: box, "data-sk-fit-fixed": "", "data-testid": "result-first", children: [_jsxs("header", { className: "sk-result-head", children: [_jsx(Heading, { children: p.headline }), p.lines, p.proof === undefined ? null : _jsx("div", { className: "sk-result-proof", children: p.proof })] }), hasReveal ? _jsx(RevealBox, { label: p.revealLabel, children: p.reveal }) : null, _jsx(PlacingsBox, { rows: p.placingRows, children: p.placings })] }), p.middle === undefined ? null : (_jsx("div", { className: "sk-result-middle", "data-sk-fit-fixed": "", "data-testid": "result-middle", children: p.middle })), p.more === undefined ? null : _jsx("div", { className: "sk-result-more", children: p.more })] }));
}
