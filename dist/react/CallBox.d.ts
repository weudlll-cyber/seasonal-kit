/**
 * @file   src/react/CallBox.tsx
 * @brief  The call slot's box and its form, written once for the linked call's slot and the shared call's (audit
 *         2026-12-26, 07-5).
 *
 * Responsibility: `useSlotForm(phone)` is the slot's collapsed form (a phone starts collapsed, a desktop in
 *                 the picture; the view moves it, and a change of layout starts over) and the window's height the
 *                 form is sized from; `CallBox` is the wrapper whose class, `hidden` and `data-sk-form` come from
 *                 ../callSlot. The call's frame in it is ./CallViewFrame's.
 * Depends on:     react, ../callSlot, ./dockSight
 * Used by:        ./CallSlotBox, ./SharedCall
 * Source:         new in the kit (the two slots had the same body).
 */
import { type ReactElement, type ReactNode } from 'react';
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
