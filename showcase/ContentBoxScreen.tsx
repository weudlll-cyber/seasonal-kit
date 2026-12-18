/**
 * @file   showcase/ContentBoxScreen.tsx
 * @brief  A fitted screen whose box is as high as its content (v0.66.3, BACKLOG 175).
 *
 * Responsibility: `?screen=content-box` shows a screen with no height of its own: two blocks of text in a root
 *                 that is its own box, as Cases' phone stage is. ./contentBox.spec.ts reads it. Never shipped.
 * Source:         new in the kit.
 */
import type { ReactElement } from 'react';

import { useFitScale } from '../src/react/useFitScale.js';

const BLOCK = { margin: 0, padding: '1rem', fontSize: 'var(--sk-fit-font-size-title)' } as const;

export function ContentBoxScreen(): ReactElement {
  const root = useFitScale<HTMLDivElement>('cases', 'content-box', true);
  return (
    <div ref={root}>
      <p style={BLOCK}>A screen as high as what it holds</p>
      <p style={BLOCK}>
        No height of its own limits it, so it stands at the scale its width gives.
      </p>
    </div>
  );
}
