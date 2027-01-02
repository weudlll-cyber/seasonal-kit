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
import { type ComponentPropsWithoutRef, type ReactElement, type Ref } from 'react';
type Props = ComponentPropsWithoutRef<'div'> & {
    readonly as?: 'div' | 'section' | 'aside' | 'ol';
    readonly boxRef?: Ref<HTMLDivElement>;
    readonly leastRows?: number;
};
export declare function ScrollBox({ as: Tag, boxRef, leastRows, className, ...props }: Props): ReactElement;
export {};
