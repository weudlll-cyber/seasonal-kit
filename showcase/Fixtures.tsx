/**
 * @file   showcase/Fixtures.tsx
 * @brief  Whole screens only a browser can judge: a docked result with a long placing list, a
 *         full header with a member's step badges, and a game's own chat in the low strip.
 *
 * Responsibility: each fills the window, so ./looks.spec.ts measures it at a viewport's own size:
 *                 - `?screen=plain-header`: the signed-out header alone (v0.33.0);
 *                 - `?screen=full-header`: the back link, a long brand, three links, an account
 *                   with its role, "Sign out", the toggle and three step badges (v0.33.0);
 *                 - `?screen=role-header&role=…`: a header with six links for a player (with a rank), an
 *                   organiser or an admin (v0.36.0; named for a game until 2026-12-26);
 *                 - `?screen=strip`: a game's own chat in the docked strip, the messages beside
 *                   the field, as docs/ADOPTION.md asks for the 100 px strip (K126;
 *                   ./strip.spec.ts).
 *                 Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { AppHeader, DockedScreen } from '../src/react/index.js';
import { FULL_HEADER, PLAIN_HEADER, rankHeader } from './Headers.js';

const LINES = Array.from({ length: 8 }, (_, i) => `Ada: message ${String(i + 1)}, good luck all`);

// A game's own chat: the messages, the newest at the bottom, beside the field.
function OwnChat(): ReactElement {
  return (
    <div className="showcase-strip-chat">
      <ul className="showcase-strip-lines" aria-label="Messages">
        {LINES.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <form className="showcase-strip-form">
        <input className="sk-input" aria-label="Message" />
      </form>
    </div>
  );
}

export function LowStrip(): ReactElement {
  return (
    <div className="showcase-screen" data-sk-game="demo">
      <div className="showcase-fill">
        <DockedScreen chat={<OwnChat />} bar="line" callId={null}>
          <p>The round.</p>
        </DockedScreen>
      </div>
    </div>
  );
}

export function RoleHeader(p: { readonly role: string }): ReactElement {
  return (
    <div data-sk-game="demo">
      <AppHeader {...rankHeader(p.role)} />
    </div>
  );
}

export function FullHeader(): ReactElement {
  return (
    <div data-sk-game="demo">
      <AppHeader {...FULL_HEADER} />
    </div>
  );
}

// A signed-out header alone, for the sign-in and register looks.
export function PlainHeader(): ReactElement {
  return (
    <div data-sk-game="demo">
      <AppHeader {...PLAIN_HEADER} />
    </div>
  );
}
