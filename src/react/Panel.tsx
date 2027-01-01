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
 *                 The options a game takes so that a swap changes none of its words or looks (K364, each one's default
 *                 is the block's own): `aria-label` (a name that is not the heading's), `titleId`, `titleLook="plain"`,
 *                 level 1, `scroll={false}` (the body never scrolls and is no Tab stop: a named region as high as its
 *                 content) and a `ref` on the section (React 19's own `ref` prop); `data-testid`, `id`, `role` and every
 *                 other `section` attribute pass through.
 * Depends on:     react, ./ScrollBox, ./useScrollTabStop, ../../css/panel.css (through ../../css/blocks.css)
 * Source:         new in the kit (K322); docs/HANDBOOK.md "Panel"; the surface is `sk-panel` of css/components.css.
 */
import {
  createElement,
  useId,
  type ComponentPropsWithRef,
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
      /** The heading's level: 1 to 6, the page's outline decides, so there is no default. */
      readonly level: 1 | 2 | 3 | 4 | 5 | 6;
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
  Omit<ComponentPropsWithRef<'section'>, 'title' | 'aria-label' | 'aria-labelledby'> & {
    /** The section's name where it is not its heading: a titled panel is named by its heading unless this says otherwise (K364). */
    readonly 'aria-label'?: string;
    /** The heading's id, for a game that points at it (default: one the block makes). */
    readonly titleId?: string;
    /** `plain`: the heading keeps the caption's place but none of its small, capital, muted look (default `caption`). */
    readonly titleLook?: 'caption' | 'plain';
    /** `false`: the body never scrolls and is no Tab stop; a named region that is as high as its content (default: the scroll box). */
    readonly scroll?: boolean;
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

// The section's name: its own `aria-label`, else its heading, else the label where there is no heading.
function nameOf(p: {
  readonly ariaLabel: string | undefined;
  readonly hasTitle: boolean;
  readonly label: string | undefined;
  readonly titleId: string;
}): Record<string, string | undefined> {
  if (p.ariaLabel !== undefined) return { 'aria-label': p.ariaLabel };
  return p.hasTitle ? { 'aria-labelledby': p.titleId } : { 'aria-label': p.label };
}

function Head(p: {
  readonly title: ReactNode;
  readonly level: number | undefined;
  readonly titleId: string;
  readonly titleLook: 'caption' | 'plain';
  readonly aside: ReactNode;
}): ReactElement | null {
  const heading =
    p.title === undefined
      ? null
      : createElement(
          `h${String(p.level)}`,
          { className: 'sk-panel-title', id: p.titleId, 'data-sk-title-look': p.titleLook },
          p.title,
        );
  if (heading === null && p.aside === undefined) return null;
  return (
    <header className="sk-panel-head">
      {heading}
      {p.aside === undefined ? null : <div className="sk-panel-aside">{p.aside}</div>}
    </header>
  );
}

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
    'aria-label': ariaLabel,
    titleId: givenId,
    titleLook = 'caption',
    scroll = true,
    ...rest
  } = p;
  const madeId = useId();
  const titleId = givenId ?? madeId;
  const stop = useScrollTabStop(
    undefined,
    label ?? (typeof title === 'string' ? title : undefined),
  );
  return (
    <section
      {...rest}
      className={[LOOKS[look], 'sk-panel-block', className].filter(Boolean).join(' ')}
      data-sk-block="panel"
      data-sk-look={look}
      data-sk-tone={tone}
      {...nameOf({ ariaLabel, hasTitle: title !== undefined, label, titleId })}
    >
      <Head title={title} level={level} titleId={titleId} titleLook={titleLook} aside={aside} />
      {scroll ? (
        <ScrollBox
          className="sk-panel-body"
          boxRef={stop}
          {...(leastRows === undefined ? {} : { leastRows })}
        >
          {children}
        </ScrollBox>
      ) : (
        <div className="sk-panel-body">{children}</div>
      )}
      {foot === undefined ? null : <footer className="sk-panel-foot">{foot}</footer>}
    </section>
  );
}
