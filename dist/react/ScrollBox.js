import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * @file   src/react/ScrollBox.tsx
 * @brief  A box that may scroll and says so: "More below" while its content continues.
 *
 * Responsibility: an element (`as`: div, section or aside) with the attributes it is given and the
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
 *                 shows whole rows only above the strip (./useWholeRows).
 * Depends on:     react, ./useScrollHint, ./useWholeRows, ../../css/scroll-box.css (a game imports it)
 * Source:         seasonal-bingo-royale apps/web/src/components/ScrollBox.tsx at 829864a, with the
 *                 class, the described-by note and a `ref` of the caller's.
 */
import { useCallback, useId, useRef, } from 'react';
import { useScrollHint } from './useScrollHint.js';
import { useWholeRows } from './useWholeRows.js';
export function ScrollBox({ as: Tag = 'div', boxRef, wholeRows = false, className, ...props }) {
    const box = useRef(null);
    const more = useScrollHint(box);
    useWholeRows(box, wholeRows);
    // Both the caller's ref and the hook's, one function between renders so neither re-attaches.
    const attach = useCallback((el) => {
        box.current = el;
        if (typeof boxRef === 'function')
            boxRef(el);
        else if (boxRef !== null && boxRef !== undefined)
            boxRef.current = el;
    }, [boxRef]);
    const note = useId();
    const described = [props['aria-describedby'], more ? note : undefined]
        .filter((id) => id !== undefined)
        .join(' ');
    return (_jsxs(_Fragment, { children: [_jsx(Tag, { ...props, ref: attach, className: className === undefined ? 'sk-scroll-box' : `sk-scroll-box ${className}`, "aria-describedby": described === '' ? undefined : described }), more ? (_jsx("span", { id: note, hidden: true, children: "More below: scroll to read on" })) : null] }));
}
