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
import { type ComponentPropsWithoutRef, type ReactElement, type Ref } from 'react';
type Props = ComponentPropsWithoutRef<'div'> & {
    readonly as?: 'div' | 'section' | 'aside' | 'ol' | 'ul';
    readonly boxRef?: Ref<HTMLDivElement>;
    readonly wholeRows?: boolean;
    readonly leastRows?: number;
};
export declare function ScrollBox({ as: Tag, boxRef, wholeRows, leastRows, className, ...props }: Props): ReactElement;
export {};
