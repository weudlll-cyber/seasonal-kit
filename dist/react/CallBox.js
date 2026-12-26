import { jsx as _jsx } from "react/jsx-runtime";
/**
 * @file   src/react/CallBox.tsx
 * @brief  The call slot's box and the call's checked iframe, written once (audit 2026-12-26, 07-5).
 *
 * Responsibility: `useSlotForm(phone)` is the slot's collapsed form (a phone starts collapsed, a desktop in
 *                 the picture; the view moves it) and the window's height; `CallBox` is the wrapper whose
 *                 class, `hidden` and `data-sk-form` come from ../callSlot; `CallIframe` is the frame with
 *                 the attributes every call frame has: the call's sandbox, `autoplay; fullscreen`, and
 *                 `strict-origin`, so the site learns the origin and not the path of the game's page (v0.20.0).
 * Depends on:     react, ../callSlot, ./dockSight, ./frameSandbox
 * Used by:        ./CallSlotBox, ./SharedCall
 * Source:         new in the kit (the two slots had the same body).
 */
import { useEffect, useState } from 'react';
import { callSlot } from '../callSlot.js';
import { useViewHeight } from './dockSight.js';
import { CALL_SANDBOX } from './frameSandbox.js';
export function useSlotForm(phone) {
    const windowHeight = useViewHeight();
    const [collapsed, setCollapsed] = useState(phone);
    useEffect(() => {
        setCollapsed(phone);
    }, [phone]);
    return { collapsed, setCollapsed, windowHeight };
}
export function CallBox(p) {
    const slot = callSlot({
        callId: p.callId,
        phone: p.phone,
        collapsed: p.collapsed,
        windowHeight: p.windowHeight,
    });
    const shown = slot !== null && p.open !== false;
    return (_jsx("div", { className: slot?.className ?? 'sk-call-slot', hidden: !shown, "data-sk-form": slot?.form, "data-testid": p.testId, children: p.lazy === true && !shown ? null : p.children }));
}
export function CallIframe(p) {
    return (_jsx("iframe", { ref: p.frame, className: "sk-call-frame", title: "Call", src: p.src, sandbox: CALL_SANDBOX, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin", "data-testid": p.testId }));
}
