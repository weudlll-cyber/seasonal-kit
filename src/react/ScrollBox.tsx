/**
 * @file   src/react/ScrollBox.tsx
 * @brief  A box that scrolls inside the slot the fit gives it (prototype "simple fit").
 *
 * Responsibility: an element (`as`: div, section, aside or ol) with the attributes it is given and the class
 *                 `sk-scroll-box`, which ../../css/scroll-box.css makes scroll vertically, with a soft shadow at its
 *                 foot while more lies below and the viewer's own row (`data-sk-own`) held at its edge. No text, no
 *                 strip, no script of its own. The box is not a Tab stop by itself: a box that scrolls takes
 *                 `useScrollTabStop` and a name from its caller (WCAG 2.1.1, axe `scrollable-region-focusable`),
 *                 as `.sk-docked-main` does. With `leastRows` it is at least as high as that many lines of rows
 *                 (./useLeastRows). The box marks the own row that is held at its edge (./ownHeld, since v0.68.0).
 *                 Inside a screen that is an other page (`DockedScreen otherPage`, ./pageKind, step B, K371) it is a plain box: no
 *                 `sk-scroll-box` class, no least rows, no held own row, so nothing scrolls inside the page that scrolls as a whole.
 * Depends on:     react, ./useLeastRows, ./ownHeld, ./pageKind, ../../css/scroll-box.css (a game imports it)
 * Source:         seasonal-bingo-royale apps/web/src/components/ScrollBox.tsx at 829864a, reduced.
 */
import { useCallback, type ComponentPropsWithoutRef, type ReactElement, type Ref } from 'react';

import { watchOwnHeld } from './ownHeld.js';
import { useOtherPage } from './pageKind.js';
import { useLeastRows } from './useLeastRows.js';

type Props = ComponentPropsWithoutRef<'div'> & {
  readonly as?: 'div' | 'section' | 'aside' | 'ol';
  // The caller's own ref to the box, for a hook of theirs (`useScrollTabStop`).
  readonly boxRef?: Ref<HTMLDivElement>;
  // The box keeps at least this many lines of rows in sight (../leastRows).
  readonly leastRows?: number;
};

export function ScrollBox({
  as: Tag = 'div',
  boxRef,
  leastRows,
  className,
  ...props
}: Props): ReactElement {
  const other = useOtherPage();
  const floor = useLeastRows<HTMLDivElement>(other ? undefined : leastRows);
  // Both the caller's ref and the hook's, one function between renders so neither re-attaches. React
  // calls what it returns when the box goes (and then does not call it with null), so what each of
  // the two gave back (`useScrollTabStop` gives its observers' release) is called there: dropped, it
  // left a ResizeObserver and a MutationObserver watching a box that was gone.
  const attach = useCallback(
    (el: HTMLDivElement | null): (() => void) | undefined => {
      if (el === null) return undefined;
      const releases: unknown[] = other ? [] : [floor(el), watchOwnHeld(el)];
      if (typeof boxRef === 'function') releases.push(boxRef(el));
      else if (boxRef !== null && boxRef !== undefined) boxRef.current = el;
      return () => {
        for (const release of releases)
          if (typeof release === 'function') (release as () => void)();
        if (typeof boxRef === 'object' && boxRef !== null) boxRef.current = null;
      };
    },
    [boxRef, floor, other],
  );
  // Typed as one element: the props and the ref are those every one of them takes.
  const Box = Tag as 'div';
  return (
    <Box
      {...props}
      ref={attach}
      className={
        [other ? undefined : 'sk-scroll-box', className].filter(Boolean).join(' ') || undefined
      }
    />
  );
}
