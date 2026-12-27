import { jsx as _jsx } from "react/jsx-runtime";
import { CALL_SANDBOX } from './frameSandbox.js';
export function CallViewFrame(p) {
    return (_jsx("iframe", { ref: p.frame, className: "sk-call-frame", title: "Call", src: p.src, sandbox: CALL_SANDBOX, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin", "data-testid": p.testId }));
}
