import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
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
import { useId } from 'react';
import { useCountdown } from './useCountdown.js';
// The countdown line: the game's seconds, or counted here to `opensAt`; nothing without either.
function Countdown(p) {
    const counted = useCountdown(p.opensAt?.at ?? null, p.opensAt?.offsetMs ?? null);
    const seconds = p.opensAt === undefined ? p.opensIn : (counted ?? undefined);
    if (seconds === undefined)
        return null;
    return (_jsxs("p", { className: "sk-start-count", role: "timer", "aria-live": "off", "data-testid": "countdown", "data-sk-volatile": true, children: ["Opens in ", _jsx("strong", { children: Math.max(0, Math.ceil(seconds)) }), " s"] }));
}
export function StartCard(p) {
    const headingId = useId();
    const facts = p.facts ?? [];
    return (_jsxs("section", { className: "sk-start-card", "data-sk-season": p.season ?? undefined, "aria-labelledby": headingId, "data-testid": "start-card", children: [_jsxs("header", { className: "sk-start-head", children: [p.season === null || p.icon === undefined ? null : (_jsx("span", { className: "sk-start-icon", "aria-hidden": "true", children: p.icon })), _jsx("h1", { id: headingId, children: p.title }), p.badge] }), p.special === undefined ? null : _jsx("div", { className: "sk-start-special", children: p.special }), facts.length === 0 ? null : (_jsx("ul", { className: "sk-start-facts", children: facts.map((fact, i) => (_jsx("li", { children: fact }, String(i)))) })), _jsx(Countdown, { opensIn: p.opensIn, opensAt: p.opensAt })] }));
}
