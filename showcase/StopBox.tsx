/**
 * @file   showcase/StopBox.tsx
 * @brief  A kit `ScrollBox` that is a Tab stop while it scrolls, as a game's box is (v0.67.3).
 *
 * Responsibility: `ScrollBox` is no Tab stop by itself (a game takes `useScrollTabStop` for it, ADOPTION);
 *                 the showcase's boxes that scroll without a hook of their own use this one, so axe's
 *                 `scrollable-region-focusable` finds nothing on them (./axe.spec.ts).
 * Depends on:     react, ../src/react/ScrollBox, ../src/react/useScrollTabStop
 * Source:         new in the kit.
 */
import { type ComponentProps, type ReactElement } from 'react';

import { ScrollBox } from '../src/react/ScrollBox.js';
import { useScrollTabStop } from '../src/react/useScrollTabStop.js';

export function StopBox(props: ComponentProps<typeof ScrollBox>): ReactElement {
  const stop = useScrollTabStop();
  return <ScrollBox {...props} boxRef={stop} />;
}
