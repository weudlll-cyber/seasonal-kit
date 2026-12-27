/**
 * @file   src/react/Panel.tsx
 * @brief  The panel block: a titled section of a screen with a body that scrolls and a foot that stays (K274).
 *
 * Responsibility: one `section` (no landmark of its own: the scrolling body is the named region), a head (the title
 *                 at the level the page's outline gives, and one `aside` slot at its end), a body and an optional foot. The body takes what the slot the
 *                 fit gives the panel leaves after head and foot, and scrolls inside it (`min-height: 0`); it is a
 *                 Tab stop and a region named by the title only while it scrolls (./useScrollTabStop). The foot is
 *                 held at the panel's foot and never scrolls away. A body of running text scrolls by its own rule
 *                 and draws no foot shadow; a body that is a list (`leastRows` given) is a `ScrollBox`, so it keeps
 *                 that many rows in sight, shows the foot shadow while more lies below and holds the viewer's own
 *                 row (`data-sk-own`) at its edge (K271). `look` is the three surfaces `.sk-panel` already has
 *                 (card, inset, plain = `--bare`); `tone` is a season's frame colour. The panel measures nothing:
 *                 its slot and the box are the only sources. No text of its own: title, body, foot and aside are
 *                 the project's.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ./headingTag, ./StartCard (the Season type),
 *                 ../../css/panel.css (taken in by ../../css/blocks.css)
 * Source:         docs/blocks/panel.md of 2026-12-26 (the design), on today's tree; the body is FocusPanel's, the
 *                 shell that of the games' panels (seasonal-mini-games RoomPanel, seasonal-bingo-royale
 *                 PatternsPanel), content and layout stay the game's.
 */
import type { ReactElement, ReactNode } from 'react';

import { HEADINGS, type HeadingLevel } from './headingTag.js';
import { ScrollBox } from './ScrollBox.js';
import type { Season } from './StartCard.js';
import { useScrollTabStop } from './useScrollTabStop.js';

export interface PanelProps {
  // The heading's text; also the body's name while it scrolls. Required: a panel has a name.
  readonly title: string;
  // The heading's level in the page's outline. Required, no default: the kit never picks it.
  readonly level: HeadingLevel;
  // The heading is read out but not shown (the body then is the panel's whole look).
  readonly titleHidden?: boolean;
  // The body: prose, a list, a `LoadState`, a `Ranking` with `scroll={false}`.
  readonly children: ReactNode;
  // Buttons or one line, held at the panel's foot.
  readonly foot?: ReactNode;
  // One small thing at the heading's end (a count, a toggle). One slot.
  readonly aside?: ReactNode;
  // The surface: `card` (the default), `inset` or `plain` (no frame, no ground).
  readonly look?: 'card' | 'inset' | 'plain';
  // A season's frame colour; the project gives the season, never a colour.
  readonly tone?: Season;
  // The body is a list: it keeps this many rows in sight and shows the foot shadow (./ScrollBox).
  readonly leastRows?: number;
}

const LOOK_CLASS = { card: '', inset: ' sk-panel--inset', plain: ' sk-panel--bare' } as const;

// The body of running text: scrolls by its own rule (css/panel.css), no `sk-scroll-box`, so no shadow.
function TextBody(p: { readonly name: string; readonly children: ReactNode }): ReactElement {
  const stop = useScrollTabStop(undefined, p.name);
  return (
    <div className="sk-panel-body" ref={stop}>
      {p.children}
    </div>
  );
}

// The body that is a list: a `ScrollBox` with the Tab stop on the box's own ref.
function ListBody(p: {
  readonly name: string;
  readonly rows: number;
  readonly children: ReactNode;
}): ReactElement {
  const stop = useScrollTabStop(undefined, p.name);
  return (
    <ScrollBox className="sk-panel-body" leastRows={p.rows} boxRef={stop}>
      {p.children}
    </ScrollBox>
  );
}

export function Panel(p: PanelProps): ReactElement {
  const Heading = HEADINGS[p.level];
  const look = p.look ?? 'card';
  // The section is no landmark of its own: the body is the named region while it scrolls, and a second one of
  // the same name would be a duplicate landmark (axe `landmark-unique`).
  return (
    <section
      className={`sk-panel sk-panel-block${LOOK_CLASS[look]}`}
      data-sk-block="panel"
      data-sk-look={look}
      data-sk-tone={p.tone}
    >
      <header className="sk-panel-head">
        <Heading
          className={
            p.titleHidden === true ? 'sk-panel-title sk-visually-hidden' : 'sk-panel-title'
          }
        >
          {p.title}
        </Heading>
        {p.aside === undefined ? null : <div className="sk-panel-aside">{p.aside}</div>}
      </header>
      {p.leastRows === undefined ? (
        <TextBody name={p.title}>{p.children}</TextBody>
      ) : (
        <ListBody name={p.title} rows={p.leastRows}>
          {p.children}
        </ListBody>
      )}
      {p.foot === undefined ? null : <footer className="sk-panel-foot">{p.foot}</footer>}
    </section>
  );
}
