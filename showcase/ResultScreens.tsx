/**
 * @file   showcase/ResultScreens.tsx
 * @brief  Three result screens of ./LargeText: a short reveal, a tall one and a headline beside a proof.
 *
 * Responsibility: `?screen=short-result` (v0.48.1, SC-N17), `tall-reveal` (v0.48.1) and `winners`
 *                 (v0.49.1, SC-N18), moved out of ./LargeText so that file stays under 300 lines
 *                 (v0.49.3). Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { ResultFrame } from '../src/react/index.js';

// A result with a short reveal: it fits where the text is not large, so it is no Tab stop
// (v0.48.1, SC-N17).
function ShortResult(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <ResultFrame
        game="cases"
        headline="Maximilian found the main prize"
        reveal={<p>The number was 42.</p>}
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="short"
      />
    </main>
  );
}

// A result whose reveal is long: its box scrolls where the screen is low (v0.48.1, SC-N17).
function TallReveal(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases" data-sk-tall="">
      <ResultFrame
        game="cases"
        layout="board"
        headline="Maximilian found the main prize first"
        reveal={
          <div>
            {Array.from({ length: 30 }, (_, i) => (
              <p key={String(i)}>Case {i + 1} held a prize that was shown after the round.</p>
            ))}
          </div>
        }
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="tall"
      />
    </main>
  );
}

// A short headline beside a proof: the headline is whole at every size, and the proof is beside
// it where the result is wide and under it where it is not (v0.49.1, SC-N18).
function Winners(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <ResultFrame
        game="cases"
        headline="The winners"
        proof={<p data-testid="proof">Seed 7f3a9c, hash 5e1d, checked by every player.</p>}
        reveal={<p>The number was 42.</p>}
        placings={
          <ol>
            <li>Maximilian</li>
          </ol>
        }
        signature="winners"
      />
    </main>
  );
}

export const RESULT_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  winners: Winners,
  'tall-reveal': TallReveal,
  'short-result': ShortResult,
};
