/**
 * @file   src/react/CallViewFrame.tsx
 * @brief  The one iframe both call slots put the website's call view in: the linked call's (./CallFrame) and the
 *         shared call's (./SharedCall).
 *
 * Responsibility: renders the frame titled "Call" with the attributes that are the security of the view, written once:
 *                 `sandbox` as the chat's frame has it (K17: scripts, the site's own cookie, forms, popups) and
 *                 popups that may leave the sandbox, because "Open the call page" opens `/calls/<id>` in a new tab as
 *                 an ordinary page of the site (K44); `allow` of `autoplay; fullscreen` and nothing more (no
 *                 microphone, camera or display capture: the view listens only, GAME-INTEGRATION §9);
 *                 `referrerPolicy` `strict-origin`, as the chat frame's: the site learns the origin, not the game's
 *                 path (v0.20.0). What differs between the two slots is given: the address, the ref the slot
 *                 connects its link on, and the test id. tests (./callFrame.test, ./callKept.test) pin the three
 *                 attributes of both frames to exactly these values.
 * Depends on:     react
 * Used by:        ./CallFrame, ./SharedCall
 * Source:         new in the kit (the rework of 2026-12-26, M10): the two frames wrote these attributes each.
 */
import type { ReactElement, RefObject } from 'react';

// The sandbox lists scripts, the site's own cookie, forms and popups, and popups that leave it: the call page must
// work as a page of its own (K44). With `allow-scripts` and `allow-same-origin` together, a framed page of the same
// origin can lift its own sandbox: the list limits popups, forms and navigation, it is no wall, so only the
// website's own pages may be framed (K17).
export const CALL_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';

export interface CallViewFrameProps {
  readonly frame: RefObject<HTMLIFrameElement | null>;
  // The view's address, with the theme it opens in.
  readonly src: string;
  readonly testId: string;
}

export function CallViewFrame(p: CallViewFrameProps): ReactElement {
  return (
    <iframe
      ref={p.frame}
      className="sk-call-frame"
      title="Call"
      src={p.src}
      sandbox={CALL_SANDBOX}
      allow="autoplay; fullscreen"
      referrerPolicy="strict-origin"
      data-testid={p.testId}
    />
  );
}
