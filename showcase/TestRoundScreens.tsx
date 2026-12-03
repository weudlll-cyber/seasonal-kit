/**
 * @file   showcase/TestRoundScreens.tsx
 * @brief  The test round's parts as whole screens: the badge with the host's switch, and the
 *         "Coming soon" notice (v0.50.0, K139).
 *
 * Responsibility: `?screen=test-round`: the host's "Test round" switch (off, then on after a
 *                 click) above a result whose lines carry the TEST badge; `?screen=testers-only`:
 *                 the notice a game shows to whoever may not enter yet. ./large.spec.ts looks at
 *                 both at the sweep's sizes and both fonts, with axe. Never shipped.
 * Source:         new in the kit.
 */
import { useState, type ReactElement } from 'react';

import { ResultFrame, TestBadge, TestersOnlyNotice, TestRoundSwitch } from '../src/react/index.js';

function TestRound(): ReactElement {
  const [on, setOn] = useState(false);
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <TestRoundSwitch checked={on} onChange={setOn} />
      <ResultFrame
        game="cases"
        headline="Maximilian found the main prize first"
        lines={<TestBadge />}
        placings={
          <ol>
            <li>Maximilian</li>
            <li>Ana</li>
            <li>Walter</li>
          </ol>
        }
        signature="test-round"
      />
    </main>
  );
}

function TestersOnly(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="cases">
      <TestersOnlyNotice />
    </main>
  );
}

export const TEST_ROUND_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'test-round': TestRound,
  'testers-only': TestersOnly,
};
