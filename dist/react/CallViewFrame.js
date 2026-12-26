import { jsx as _jsx } from "react/jsx-runtime";
export const CALL_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
export function CallViewFrame(p) {
    return (_jsx("iframe", { ref: p.frame, className: "sk-call-frame", title: "Call", src: p.src, sandbox: CALL_SANDBOX, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin", "data-testid": p.testId }));
}
