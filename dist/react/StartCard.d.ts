/**
 * @file   src/react/StartCard.tsx
 * @brief  The page "before the round": the round's season, its title, a badge, the game's special block, its facts as a
 *         list and the time left, filled by the game (a page that is not the game screen, step B, K378).
 *
 * Responsibility: the start page is a page like the lobby and the result: it stands in `DockedScreen otherPage`, has the
 *                 height of its content and the window scrolls (../../css/page.css); it is not fitted, holds no scroll box of
 *                 its own and has no Tab stop. It is flat, as every panel on such a page is: a rule in the round's season
 *                 above it (the icon's ring too), no card frame and no tint. It holds the head (the game's season icon, the
 *                 title in the largest type, a badge such as "Halving round"), the game's special block, its facts and, when
 *                 the game gives `opensIn`, "Opens in N s" as a timer that is not read out every second (without it, no
 *                 countdown). A game whose rounds show no season passes `season` null: no tint, no icon. The words and icons
 *                 are the game's; the frame holds only their places. With `opensAt` (v0.24.0) the card counts down itself on
 *                 the server's clock (./useCountdown). The countdown line carries `data-sk-volatile` itself, so a picture of
 *                 the card (`capture`) paints over it and no game has to mark it (K313).
 * Source:         seasonal-mini-games apps/web/src/round/RoundIntro.tsx and roundIntro.css at
 *                 866df03 (its season names, specials and facts stay in the game). Its fit (`useFitScale`, the scroll Tab stop and
 *                 the `signature` prop) went with step B (K378).
 * Spec:           Mini Games DECISIONS O36, O93, O111; kit DECISIONS K14, K378
 */
import { type ReactElement, type ReactNode } from 'react';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export interface StartCardProps {
    readonly season: Season | null;
    readonly title: string;
    readonly icon?: ReactNode;
    readonly badge?: ReactNode;
    readonly special?: ReactNode;
    readonly facts?: readonly ReactNode[];
    readonly opensIn?: number;
    readonly opensAt?: {
        readonly at: number | null;
        readonly offsetMs: number | null;
    };
}
export declare function StartCard(p: StartCardProps): ReactElement;
