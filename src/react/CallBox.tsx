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
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { callSlot } from '../callSlot.js';
import { useViewHeight } from './dockSight.js';

export function useSlotForm(phone: boolean): {
  readonly collapsed: boolean;
  readonly setCollapsed: (collapsed: boolean) => void;
  readonly windowHeight: number;
} {
  const windowHeight = useViewHeight();
  const [collapsed, setCollapsed] = useState(phone);
  useEffect(() => {
    setCollapsed(phone);
  }, [phone]);
  return { collapsed, setCollapsed, windowHeight };
}

export interface CallBoxProps {
  readonly callId: number | null;
  readonly phone: boolean;
  readonly collapsed: boolean;
  readonly windowHeight: number;
  // False hides the box though the slot would show (a call that ended).
  readonly open?: boolean;
  // True: the children are in the box only while it shows (the call's frame is loaded for a call);
  // false: they stay while it is hidden (the shared call's view keeps learning of a share).
  readonly lazy?: boolean;
  readonly testId: string;
  readonly children?: ReactNode;
}

export function CallBox(p: CallBoxProps): ReactElement {
  const slot = callSlot({
    callId: p.callId,
    phone: p.phone,
    collapsed: p.collapsed,
    windowHeight: p.windowHeight,
  });
  const shown = slot !== null && p.open !== false;
  return (
    <div
      className={slot?.className ?? 'sk-call-slot'}
      hidden={!shown}
      data-sk-form={slot?.form}
      data-testid={p.testId}
    >
      {p.lazy === true && !shown ? null : p.children}
    </div>
  );
}
