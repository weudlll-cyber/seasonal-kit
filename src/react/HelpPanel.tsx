/**
 * @file   src/react/HelpPanel.tsx
 * @brief  The help as a layer over the screen's play area (K263).
 *
 * Responsibility: `HelpPanel` draws the project's `HelpContent` (./helpContent) in one look: the title, a
 *                 Close button, and the sections in the kit's order with the kit's headings, each short
 *                 paragraphs and/or one list as plain text. It is a layer over the docked screen's play
 *                 area, portalled into the docked screen's overlay layer (./dockedLayer), which has the
 *                 content's place by CSS alone, nothing measured: the game keeps running underneath and
 *                 the chat strip, the call and the bar stay in sight and usable beside it; on a phone it is
 *                 the whole area above the chat bar. With no docked screen it is `position: fixed` over the
 *                 window, in the page's body. It is not modal (`aria-modal` is false). The focus moves to Close when it
 *                 opens; its body of running text scrolls inside it as a box of its own (`.sk-help-body`, a
 *                 Tab stop while it scrolls). It is no `ScrollBox`: `sk-scroll-box` is the class of a list
 *                 and draws the foot shadow, which must not lie over a heading of running text (K271).
 *                 Closing is the caller's (`onClose`): ./HelpButton, which also gives Escape and the focus
 *                 back to the button. Minimum space: the whole play area.
 * Depends on:     react, react-dom, ./helpContent, ./useScrollTabStop, ./dockedLayer
 * Source:         new in the kit (K263); the content of seasonal-mini-games apps/web/src/lobby/Lobby.tsx
 *                 ("how to play") at origin/master is what it replaces.
 */
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { createPortal } from 'react-dom';

import { dockedLayer } from './dockedLayer.js';
import { HELP_SECTIONS, type HelpContent, type HelpSection } from './helpContent.js';
import { useScrollTabStop } from './useScrollTabStop.js';

export interface HelpPanelProps {
  readonly content: HelpContent;
  readonly onClose: () => void;
  // The id a button names in `aria-controls`.
  readonly id?: string;
}

function Section(p: { readonly heading: string; readonly section: HelpSection }): ReactElement {
  const id = useId();
  return (
    <section className="sk-help-section" aria-labelledby={id}>
      <h3 id={id} className="sk-help-heading">
        {p.heading}
      </h3>
      {(p.section.paragraphs ?? []).map((text, i) => (
        <p key={String(i)}>{text}</p>
      ))}
      {p.section.list === undefined ? null : (
        <ul>
          {p.section.list.map((text, i) => (
            <li key={String(i)}>{text}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function HelpPanel(p: HelpPanelProps): ReactElement {
  const titleId = useId();
  // Where it opens: the docked screen's layer, else the body. The screen is mounted before a button opens it.
  const [host] = useState(() => dockedLayer() ?? document.body);
  const close = useRef<HTMLButtonElement>(null);
  const stop = useScrollTabStop(undefined, 'Help text');
  useEffect(() => {
    close.current?.focus();
  }, []);
  return createPortal(
    <div
      id={p.id}
      className="sk-help-panel"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      data-sk-block="help-panel"
    >
      <div className="sk-help-head">
        <h2 id={titleId} className="sk-help-title">
          {p.content.title ?? 'Help'}
        </h2>
        <button ref={close} type="button" className="sk-btn" onClick={p.onClose}>
          Close
        </button>
      </div>
      <div className="sk-help-body" ref={stop}>
        {HELP_SECTIONS.flatMap(({ key, heading }) => {
          const section = p.content[key];
          return section === undefined
            ? []
            : [<Section key={key} heading={heading} section={section} />];
        })}
      </div>
    </div>,
    host,
  );
}
