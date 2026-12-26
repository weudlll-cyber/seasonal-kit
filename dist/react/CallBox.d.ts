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
import { type ReactElement, type ReactNode, type Ref } from 'react';
export declare function useSlotForm(phone: boolean): {
    readonly collapsed: boolean;
    readonly setCollapsed: (collapsed: boolean) => void;
    readonly windowHeight: number;
};
export interface CallBoxProps {
    readonly callId: number | null;
    readonly phone: boolean;
    readonly collapsed: boolean;
    readonly windowHeight: number;
    readonly open?: boolean;
    readonly lazy?: boolean;
    readonly testId: string;
    readonly children?: ReactNode;
}
export declare function CallBox(p: CallBoxProps): ReactElement;
export interface CallIframeProps {
    readonly frame: Ref<HTMLIFrameElement>;
    readonly src: string;
    readonly testId: string;
}
export declare function CallIframe(p: CallIframeProps): ReactElement;
