/**
 * @file   showcase/WinterCard.tsx
 * @brief  The winter start card the showcase's pages and its large-text screen show, in one place (K378).
 *
 * Responsibility: `WinterCard({ title })` is the kit's `StartCard` for a winter round (an icon, a badge, a special, two
 *                 facts, four minutes to open), so the two screens that show it (./OtherPages, ./LargeText) do not each
 *                 carry the same lines. Never shipped.
 * Depends on:     react, ../src/react/index
 * Used by:        ./OtherPages.tsx, ./LargeText.tsx
 * Source:         new in the kit (K378): the two copies in ./OtherPages and ./LargeText.
 */
import type { ReactElement } from 'react';

import { StartCard } from '../src/react/index.js';

export function WinterCard(p: { readonly title: string }): ReactElement {
  return (
    <StartCard
      season="winter"
      title={p.title}
      icon={<span className="sk-season-icon" data-sk-season="winter" />}
      badge={<span className="showcase-pill">Halving round</span>}
      special={
        <>
          <h2>Snowfall</h2>
          <p>Every guess counts twice.</p>
        </>
      }
      facts={['Shared number between 1 and 100', 'Cooldown 3 s between guesses']}
      opensIn={4}
    />
  );
}
