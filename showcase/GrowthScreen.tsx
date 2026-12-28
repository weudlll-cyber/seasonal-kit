/**
 * @file   showcase/GrowthScreen.tsx
 * @brief  The kit's start card in a column of a fixed height, its facts line growing as players join (K286).
 *
 * Responsibility: `?screen=growth` is Seasonal Cases' start page reduced to what the fit sees: the kit's `StartCard`
 *                 (the fit's root, no box of its own) as the one flex item of a column whose height is given by the page,
 *                 the card taking what the column leaves it and size-contained as Cases has it, and its facts line "N
 *                 picked", which a `sk-growth` event on the window changes (the card fits again on its signature). The
 *                 card has a game's own `transition` on its sizes (./showcase.css). The spec ./fitGrowth.spec.ts joins players in steps and judges every fitting. Never shipped.
 * Depends on:     react, ../src/react/StartCard
 * Source:         new in the kit (v0.68.0, kit fault KF-11; the layout is that of seasonal-cases' shell.css).
 */
import { useEffect, useState, type ReactElement } from 'react';

import { StartCard } from '../src/react/StartCard.js';

export function GrowthScreen(): ReactElement {
  const [picked, setPicked] = useState(0);
  useEffect(() => {
    const on = (e: Event): void => {
      setPicked((e as CustomEvent<number>).detail);
    };
    window.addEventListener('sk-growth', on);
    return () => {
      window.removeEventListener('sk-growth', on);
    };
  }, []);
  return (
    <div id="growth-top">
      <StartCard
        season="winter"
        title="The next show"
        icon={<span style={{ display: 'block', width: '100%', height: '100%' }} />}
        badge={<span className="showcase-pill">Registration open</span>}
        special={<p>&nbsp;</p>}
        facts={[`30 cases · 3 prizes · ${String(picked)} picked`]}
        signature={`growth:${String(picked)}`}
      />
    </div>
  );
}
