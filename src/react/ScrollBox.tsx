/**
 * @file   src/react/ScrollBox.tsx
 * @brief  A box that may scroll and says so: "More below" while its content continues.
 *
 * Responsibility: an element (`as`: div, section, aside, ol or ul) with the attributes it is given and the
 *                 class `sk-scroll-box`, marked by ./useScrollHint so ../../css/scroll-box.css
 *                 draws the sign at its bottom edge. The sign is a picture for the eye
 *                 (it has an empty alternative); while more lies below, the box is described by
 *                 a note for screen readers, "More below: scroll to read on" (a hidden element
 *                 beside it that `aria-describedby` names, so the box's own content is untouched).
 *                 The box is not a Tab stop by itself: a box that scrolls takes `useScrollTabStop`
 *                 and a name from its caller (WCAG 2.1.1, axe `scrollable-region-focusable`), as
 *                 `.sk-docked-main` does. It needs a height the content can exceed, from the
 *                 caller's style (`overflow-y: auto`). The sweep's probe and floors know the sign
 *                 and do not count it as a cover. With `wholeRows` (since v0.62.0) the box, a list,
 *                 shows whole rows only above the strip (./useWholeRows). With `leastRows` (since
 *                 v0.65.0) it is at least as high as that many lines of rows (./useLeastRows). The viewer's
 *                 row (`data-sk-own`) is pinned while out of sight where the box holds its copy (./useOwnPin).
 * Depends on:     react, ./useLeastRows, ./useOwnPin, ./useScrollHint, ./useWholeRows, ../../css/scroll-box.css (a game imports it)
 * Source:         seasonal-bingo-royale apps/web/src/components/ScrollBox.tsx at 829864a, with the
 *                 class, the described-by note and a `ref` of the caller's.
 */
import {
  useCallback,
  useId,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type Ref,
} from 'react';

import { useLeastRows } from './useLeastRows.js';
import { useOwnPin } from './useOwnPin.js';
import { useScrollHint } from './useScrollHint.js';
import { useWholeRows } from './useWholeRows.js';

type Props = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section' | 'aside' | 'ol' | 'ul';
  // The caller's own ref to the box, for a hook of theirs (`useScrollTabStop`).
  readonly boxRef?: Ref<HTMLDivElement>;
  // A list box: what shows above the strip is whole rows only (v0.62.0, ../wholeRows).
  readonly wholeRows?: boolean;
  // The box keeps at least this many lines of rows in sight (v0.65.0, ../leastRows).
  readonly leastRows?: number;
};

export function ScrollBox({
  as: Tag = 'div',
  boxRef,
  wholeRows = false,
  leastRows,
  className,
  ...props
}: Props): ReactElement {
  const box = useRef<HTMLDivElement | null>(null);
  const more = useScrollHint(box);
  useWholeRows(box, wholeRows);
  const floor = useLeastRows<HTMLDivElement>(leastRows);
  // Pins the viewer's row where the box holds one and its copy (v0.65.0, ../ownPin).
  const pin = useOwnPin<HTMLDivElement>();
  const unpin = useRef<(() => void) | undefined>(undefined);
  const unfloor = useRef<(() => void) | undefined>(undefined);
  // Both the caller's ref and the hook's, one function between renders so neither re-attaches.
  const attach = useCallback(
    (el: HTMLDivElement | null): void => {
      box.current = el;
      unfloor.current?.();
      unfloor.current = floor(el) ?? undefined;
      unpin.current?.();
      unpin.current = pin(el) ?? undefined;
      if (typeof boxRef === 'function') boxRef(el);
      else if (boxRef !== null && boxRef !== undefined) boxRef.current = el;
    },
    [boxRef, floor, pin],
  );
  // Typed as one element: the props and the ref are those every one of them takes.
  const Box = Tag as 'div';
  const note = useId();
  const described = [props['aria-describedby'], more ? note : undefined]
    .filter((id) => id !== undefined)
    .join(' ');
  return (
    <>
      <Box
        {...props}
        ref={attach}
        data-sk-least-rows={leastRows}
        className={className === undefined ? 'sk-scroll-box' : `sk-scroll-box ${className}`}
        aria-describedby={described === '' ? undefined : described}
      />
      {more ? (
        <span id={note} hidden>
          More below: scroll to read on
        </span>
      ) : null}
    </>
  );
}
