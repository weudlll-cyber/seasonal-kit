/**
 * @file   showcase/TestRoundScreens.tsx
 * @brief  The test round's parts as whole screens: the badge with the host's switch, and the
 *         "Coming soon" notice (v0.50.0, K139).
 *
 * Responsibility: `?screen=test-round`: the host's "Test round" switch (off, then on after a
 *                 click) above a panel whose lines carry the TEST badge; `?screen=testers-only`:
 *                 the notice a game shows to whoever may not enter yet. ./large.spec.ts looks at
 *                 both at the sweep's sizes and both fonts, with axe. Never shipped.
 * Source:         new in the kit.
 */
import { useState, type ReactElement } from 'react';

import { Panel, TestBadge, TestersOnlyNotice, TestRoundSwitch } from '../src/react/index.js';

function TestRound(): ReactElement {
  const [on, setOn] = useState(false);
  return (
    <main className="showcase-panel" data-sk-game="demo">
      <TestRoundSwitch checked={on} onChange={setOn} />
      <Panel title="Maximilian found the main prize first" level={2}>
        <TestBadge />
        <ol>
          <li>Maximilian</li>
          <li>Ana</li>
          <li>Walter</li>
        </ol>
      </Panel>
    </main>
  );
}

function TestersOnly(): ReactElement {
  return (
    <main className="showcase-panel" data-sk-game="demo">
      <TestersOnlyNotice />
    </main>
  );
}

export const TEST_ROUND_SCREENS: Readonly<Record<string, () => ReactElement>> = {
  'test-round': TestRound,
  'testers-only': TestersOnly,
};
