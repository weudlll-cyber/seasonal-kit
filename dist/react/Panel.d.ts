/**
 * @file   src/react/Panel.tsx
 * @brief  The panel block: a titled section of a screen with a body that scrolls and a foot that stays (K274).
 *
 * Responsibility: one `section` (no landmark of its own: the scrolling body is the named region), a head (the title
 *                 at the level the page's outline gives, and one `aside` slot at its end), a body and an optional foot. The body takes what the slot the
 *                 fit gives the panel leaves after head and foot, and scrolls inside it (`min-height: 0`); it is a
 *                 Tab stop and a region named by the title only while it scrolls (./useScrollTabStop). The foot is
 *                 held at the panel's foot and never scrolls away. A body of running text scrolls by its own rule
 *                 and draws no foot shadow; a body that is a list (`leastRows` given) is a `ScrollBox`, so it keeps
 *                 that many rows in sight, shows the foot shadow while more lies below and holds the viewer's own
 *                 row (`data-sk-own`) at its edge (K271). `look` is the three surfaces `.sk-panel` already has
 *                 (card, inset, plain = `--bare`); `tone` is a season's frame colour. The panel measures nothing:
 *                 its slot and the box are the only sources. No text of its own: title, body, foot and aside are
 *                 the project's.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ./headingTag, ./StartCard (the Season type),
 *                 ../../css/panel.css (taken in by ../../css/blocks.css)
 * Source:         docs/blocks/panel.md of 2026-12-26 (the design), on today's tree; the body is FocusPanel's, the
 *                 shell that of the games' panels (seasonal-mini-games RoomPanel, seasonal-bingo-royale
 *                 PatternsPanel), content and layout stay the game's.
 */
import type { ReactElement, ReactNode } from 'react';
import { type HeadingLevel } from './headingTag.js';
import type { Season } from './StartCard.js';
export interface PanelProps {
    readonly title: string;
    readonly level: HeadingLevel;
    readonly titleHidden?: boolean;
    readonly children: ReactNode;
    readonly foot?: ReactNode;
    readonly aside?: ReactNode;
    readonly look?: 'card' | 'inset' | 'plain';
    readonly tone?: Season;
    readonly leastRows?: number;
}
export declare function Panel(p: PanelProps): ReactElement;
