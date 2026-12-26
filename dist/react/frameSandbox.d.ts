/**
 * @file   src/react/frameSandbox.ts
 * @brief  The sandbox attributes of the website's frames, written once (K17, 07-4 of the 2026-12-26 audit).
 *
 * Responsibility: `CHAT_SANDBOX` is the chat frame's sandbox (scripts, the site's own cookie, forms and the
 *                 login popup); `CALL_SANDBOX` adds the popups that may leave it, as the call frame needs.
 * Used by:        ./WebsiteChatFrame, ./CallFrame, ./SharedCall
 * Source:         new in the kit (the chat's string was Mini Games', the call's string a copy with one word more).
 */
export declare const CHAT_SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups";
export declare const CALL_SANDBOX = "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox";
