import { jsx as _jsx } from "react/jsx-runtime";
// The sandbox lists scripts, the site's own cookie, forms and popups, and popups that leave it: the call page must
// work as a page of its own (K44). With `allow-scripts` and `allow-same-origin` together, a framed page of the same
// origin can lift its own sandbox: the list limits popups, forms and navigation, it is no wall, so only the
// website's own pages may be framed (K17).
export const CALL_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox';
export function CallViewFrame(p) {
    return (_jsx("iframe", { ref: p.frame, className: "sk-call-frame", title: "Call", src: p.src, sandbox: CALL_SANDBOX, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin", "data-testid": p.testId }));
}
