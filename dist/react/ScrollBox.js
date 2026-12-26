import { jsx as _jsx } from "react/jsx-runtime";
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
 *                 (./useLeastRows).
 * Depends on:     react, ./useLeastRows, ../../css/scroll-box.css (a game imports it)
 * Source:         seasonal-bingo-royale apps/web/src/components/ScrollBox.tsx at 829864a, reduced.
 */
import { useCallback, useRef, } from 'react';
import { useLeastRows } from './useLeastRows.js';
export function ScrollBox({ as: Tag = 'div', boxRef, leastRows, className, ...props }) {
    const floor = useLeastRows(leastRows);
    const unfloor = useRef(undefined);
    // Both the caller's ref and the hook's, one function between renders so neither re-attaches.
    const attach = useCallback((el) => {
        unfloor.current?.();
        unfloor.current = floor(el) ?? undefined;
        if (typeof boxRef === 'function')
            boxRef(el);
        else if (boxRef !== null && boxRef !== undefined)
            boxRef.current = el;
    }, [boxRef, floor]);
    // Typed as one element: the props and the ref are those every one of them takes.
    const Box = Tag;
    return (_jsx(Box, { ...props, ref: attach, "data-sk-least-rows": leastRows, className: className === undefined ? 'sk-scroll-box' : `sk-scroll-box ${className}` }));
}
