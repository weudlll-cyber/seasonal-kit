/**
 * @file   src/react/BackLink.tsx
 * @brief  The way back to the website: "← Seasonal Entertainment" at the top left, website
 *         mode only.
 *
 * Responsibility: an ordinary link to the website's games page `/games`, root-relative because
 *                 the game runs under `/games/<slug>/` on the website's origin: same tab, no
 *                 popup. Small and muted (../../css/shell.css `sk-back-link`), in light and dark,
 *                 on its own short first row at phone width. In standalone mode it renders
 *                 nothing. The words are a part of their own (`sk-back-words`), which
 *                 ./GameBar's `back` uses to show the arrow alone on a phone (since v0.12.0). `inBar` (since
 *                 v0.48.0) gives a link in a game's own band of one row the same place and the
 *                 same phone arrow (the class `sk-back-link-bar`, ../../css/shell.css).
 * Source:         seasonal-bingo-royale apps/web/src/shell/AppShell.tsx and shell.css
 *                 (`shell-back`) at a43209a; Mini Games has no back link yet (866df03).
 * Spec:           Seasonal Entertainment docs/GAME-INTEGRATION.md §8 (at e7b995c)
 */
import type { ReactElement } from 'react';
export interface BackLinkProps {
    readonly websiteMode: boolean;
    /**
     * The link sits in a flex bar of one row that is not the kit's game bar (a game's own band):
     * it keeps its place and shows the arrow alone on a phone (since v0.48.0). The game bar needs
     * no such flag.
     */
    readonly inBar?: boolean;
}
export declare function BackLink(p: BackLinkProps): ReactElement | null;
