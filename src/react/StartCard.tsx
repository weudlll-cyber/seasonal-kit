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
import { useId, type ReactElement, type ReactNode } from 'react';

import { useCountdown } from './useCountdown.js';

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface StartCardProps {
  // The round's season, or null for a game whose rounds show no season.
  readonly season: Season | null;
  // The season's name, or the game's own for a seasonless game.
  readonly title: string;
  // The season's icon (decorative), the head's badge, the special's block: the game's.
  readonly icon?: ReactNode;
  readonly badge?: ReactNode;
  readonly special?: ReactNode;
  readonly facts?: readonly ReactNode[];
  // Whole seconds until the round opens. Optional since v0.22.0 (Seasonal Cases' rounds open when
  // the organiser says so): without it the card has no countdown at all, not "Opens in 0 s".
  readonly opensIn?: number;
  // Instead of opensIn (since v0.24.0): the moment the round opens by the server's clock (ms) and
  // the clock's offset (`clockOffset`, null until measured); the card counts down itself and
  // shows nothing until both are known. Given together with opensIn, this one counts.
  readonly opensAt?: { readonly at: number | null; readonly offsetMs: number | null };
}

// The countdown line: the game's seconds, or counted here to `opensAt`; nothing without either.
function Countdown(p: {
  readonly opensIn: StartCardProps['opensIn'];
  readonly opensAt: StartCardProps['opensAt'];
}): ReactElement | null {
  const counted = useCountdown(p.opensAt?.at ?? null, p.opensAt?.offsetMs ?? null);
  const seconds = p.opensAt === undefined ? p.opensIn : (counted ?? undefined);
  if (seconds === undefined) return null;
  return (
    <p
      className="sk-start-count"
      role="timer"
      aria-live="off"
      data-testid="countdown"
      data-sk-volatile
    >
      Opens in <strong>{Math.max(0, Math.ceil(seconds))}</strong> s
    </p>
  );
}

export function StartCard(p: StartCardProps): ReactElement {
  const headingId = useId();
  const facts = p.facts ?? [];
  return (
    <section
      className="sk-start-card"
      data-sk-season={p.season ?? undefined}
      aria-labelledby={headingId}
      data-testid="start-card"
    >
      <header className="sk-start-head">
        {p.season === null || p.icon === undefined ? null : (
          <span className="sk-start-icon" aria-hidden="true">
            {p.icon}
          </span>
        )}
        <h1 id={headingId}>{p.title}</h1>
        {p.badge}
      </header>
      {p.special === undefined ? null : <div className="sk-start-special">{p.special}</div>}
      {facts.length === 0 ? null : (
        <ul className="sk-start-facts">
          {facts.map((fact, i) => (
            <li key={String(i)}>{fact}</li>
          ))}
        </ul>
      )}
      <Countdown opensIn={p.opensIn} opensAt={p.opensAt} />
    </section>
  );
}
