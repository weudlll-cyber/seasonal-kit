/**
 * @file   showcase/DockFootScreen.tsx
 * @brief  Lists in a docked screen's scrolling main column, one reaching below it, over the docked chat (v0.68.0, K294, KF-20): `?screen=dock-foot`.
 *
 * Responsibility: a docked screen (`DockedScreen`, chat strip under it) whose main column holds `#inside`, a list that
 *                 ends inside the column with rows below its foot, and `#reach`, a list taller than the column, so its foot lies
 *                 under the column's edge, over the chat's top. ./dockFoot.spec.ts reads the chat's top for any shadow.
 *                 Never shipped.
 * Source:         new in the kit (v0.68.0); the shape is Seasonal Cases' registration board over its chat.
 */
import type { ReactElement } from 'react';

import { DockedScreen, ScrollBox } from '../src/react/index.js';

const rows = (n: number): ReactElement[] =>
  Array.from({ length: n }, (_, i) => (
    <p key={i} style={{ margin: 0, height: 30 }}>
      row {i + 1}
    </p>
  ));

// `?held=1`: one list, `#held`, with the viewer's own row (the sixth) below its foot, so the row is held at the foot; the
// spec gives the box a height that ends its bottom edge at a fraction of a device pixel (Bingo's final result, KF-28).
function HeldScreen(): ReactElement {
  return (
    <div className="showcase-screen" data-sk-game="demo">
      <div className="showcase-fill">
        <DockedScreen
          chat={<div style={{ padding: 8, minHeight: 90 }}>The chat</div>}
          bar="line"
          callId={null}
        >
          <ScrollBox id="held" style={{ height: 120, width: 300, flexShrink: 0 }}>
            {Array.from({ length: 12 }, (_, i) => (
              <p
                key={i}
                id={`held-${String(i)}`}
                {...(i === 5 ? { 'data-sk-own': '' } : {})}
                style={{ margin: 0, height: 30 }}
              >
                row {i + 1}
              </p>
            ))}
          </ScrollBox>
          <p style={{ margin: 0, height: 400, flex: 'none' }}>what follows the list</p>
        </DockedScreen>
      </div>
    </div>
  );
}

export function DockFootScreen(): ReactElement {
  if (new URLSearchParams(window.location.search).get('held') === '1') return <HeldScreen />;
  return (
    <div className="showcase-screen" data-sk-game="demo">
      <div className="showcase-fill">
        <DockedScreen
          chat={<div style={{ padding: 8, minHeight: 90 }}>The chat</div>}
          bar="line"
          callId={null}
        >
          <ScrollBox id="inside" style={{ height: 120, width: 300, flexShrink: 0 }}>
            {rows(8)}
          </ScrollBox>
          <ScrollBox id="reach" style={{ height: '100vh', width: 300, flexShrink: 0 }}>
            {rows(40)}
          </ScrollBox>
        </DockedScreen>
      </div>
    </div>
  );
}
