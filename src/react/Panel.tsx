/**
 * @file   src/react/Panel.tsx
 * @brief  A titled section of a screen: a heading, a body that scrolls where its slot is low, an optional foot (K322).
 *
 * Responsibility: one `<section data-sk-block="panel">` with the kit's card surface (`sk-panel`, `--inset`, `--bare`:
 *                 the `look`), a head (the title as a heading of the level the project gives, and one `aside`), a body
 *                 and a foot held at the panel's foot. The body is a `ScrollBox` (./ScrollBox): where the slot the page
 *                 gives the panel is lower than its content the body scrolls, with the kit's foot shadow, the thin
 *                 scrollbar and the viewer's own row held at its edge; where the panel has no slot of its own (a plain
 *                 page, no fit) the body is as high as its content and nothing scrolls. A body that scrolls is a Tab
 *                 stop named by `label` (else the title where it is text), a `role="region"` while it scrolls
 *                 (./useScrollTabStop). `leastRows` is passed to the box (a list keeps that many rows in sight). The
 *                 panel measures nothing, writes no scale and reads no `--fit`. The heading `level` is the project's:
 *                 the kit never picks it, so a page cannot get a wrong outline silently. A panel with no visible title
 *                 gives `label`, its name. The words are the project's: the panel has none of its own.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ../../css/panel.css (through ../../css/blocks.css)
 * Source:         new in the kit (K322); docs/HANDBOOK.md "Panel"; the surface is `sk-panel` of css/components.css.
 */
import {
  createElement,
  useId,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
} from 'react';

import { ScrollBox } from './ScrollBox.js';
import { useScrollTabStop } from './useScrollTabStop.js';

/** The four seasons a panel's frame may take its colour from (the kit's season tokens). */
export type PanelTone = 'spring' | 'summer' | 'autumn' | 'winter';

type Named =
  | {
      /** The heading's text. */
      readonly title: ReactNode;
      /** The heading's level: 2 to 6, the page's outline decides, so there is no default. */
      readonly level: 2 | 3 | 4 | 5 | 6;
      /** The body's name while it scrolls; the title where it is a string and none is given. */
      readonly label?: string;
    }
  | {
      readonly title?: undefined;
      readonly level?: undefined;
      /** The panel's name where no heading is shown. */
      readonly label: string;
    };

export type PanelProps = Named &
  Omit<ComponentPropsWithoutRef<'section'>, 'title' | 'aria-label' | 'aria-labelledby'> & {
    /** One small thing at the heading's end (a count, a toggle). One slot. */
    readonly aside?: ReactNode;
    /** Buttons or one line, held at the panel's foot and never scrolled away. */
    readonly foot?: ReactNode;
    /** `card` (default), `inset` (the second ground) or `plain` (no frame, no ground). */
    readonly look?: 'card' | 'inset' | 'plain';
    /** A season's colour on the frame. */
    readonly tone?: PanelTone;
    /** The rows the body keeps in sight when it is a list (./useLeastRows). */
    readonly leastRows?: number;
  };

const LOOKS = {
  card: 'sk-panel',
  inset: 'sk-panel sk-panel--inset',
  plain: 'sk-panel sk-panel--bare',
} as const;

export function Panel(p: PanelProps): ReactElement {
  const {
    title,
    level,
    label,
    aside,
    foot,
    look = 'card',
    tone,
    leastRows,
    className,
    children,
    ...rest
  } = p;
  const titleId = useId();
  const named = label ?? (typeof title === 'string' ? title : undefined);
  const stop = useScrollTabStop(undefined, named);
  const heading =
    title === undefined
      ? null
      : createElement(`h${String(level)}`, { className: 'sk-panel-title', id: titleId }, title);
  return (
    <section
      {...rest}
      className={[LOOKS[look], 'sk-panel-block', className].filter(Boolean).join(' ')}
      data-sk-block="panel"
      data-sk-look={look}
      data-sk-tone={tone}
      {...(title === undefined ? { 'aria-label': label } : { 'aria-labelledby': titleId })}
    >
      {heading === null && aside === undefined ? null : (
        <header className="sk-panel-head">
          {heading}
          {aside === undefined ? null : <div className="sk-panel-aside">{aside}</div>}
        </header>
      )}
      <ScrollBox
        className="sk-panel-body"
        boxRef={stop}
        {...(leastRows === undefined ? {} : { leastRows })}
      >
        {children}
      </ScrollBox>
      {foot === undefined ? null : <footer className="sk-panel-foot">{foot}</footer>}
    </section>
  );
}
