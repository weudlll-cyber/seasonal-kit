/**
 * @file   showcase/CrashShowcase.tsx
 * @brief  The crash screen as a whole page (`?screen=crash`, K299).
 *
 * Responsibility: the kit's `CrashScreen` alone in the window, as a project shows it. `?message=long` gives it a long
 *                 sentence, `?foot=1` a foot, `?throws=1` shows it through `CrashBoundary` around a page that throws
 *                 when it renders. The Reload button counts its presses in `data-reloads` of `#crash-host` instead of
 *                 reloading the page, so a spec can press it. Never shipped.
 * Source:         new in the kit (K299).
 */
import { useState, type ReactElement } from 'react';

import { CrashBoundary, CrashScreen } from '../src/react/index.js';

const LONG =
  'The board could not be drawn because the answer the server sent was in a form this page does not know, and ' +
  'this longer sentence wraps so that the button stands under it at any window and at any font size.';

function Broken(): never {
  throw new Error('the page failed to render');
}

export function CrashShowcase(): ReactElement {
  const params = new URLSearchParams(window.location.search);
  const [reloads, setReloads] = useState(0);
  const common = {
    onReload: () => {
      setReloads((n) => n + 1);
    },
    ...(params.get('message') === 'long' ? { message: LONG } : {}),
    ...(params.get('foot') === '1' ? { foot: <span>build 0.69.0 · abc1234</span> } : {}),
  };
  return (
    <div data-testid="crash-host" data-reloads={reloads}>
      {params.get('throws') === '1' ? (
        <CrashBoundary {...common}>
          <Broken />
        </CrashBoundary>
      ) : (
        <CrashScreen {...common} />
      )}
    </div>
  );
}
