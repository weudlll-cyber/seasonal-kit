// @vitest-environment jsdom
/**
 * @file   src/react/chatBarLine.test.tsx
 * @brief  The closed chat bar's newest line and the name rule (K177).
 *
 * Responsibility: an author's first 10 characters are a part of their own, which the style never
 *                 cuts, the whole name is the line's tooltip, the line's words stay as they were,
 *                 and the button is named with the name in one piece.
 * Depends on:     vitest, jsdom, @testing-library/react
 * Source:         new in the kit.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, expect, it } from 'vitest';

import { ChatDock } from './ChatDock.js';
import { useDockArrivals } from './dockSight.js';

afterEach(cleanup);

const AUTHOR = 'Maximiliane-Wilhelmine';

// A game's own chat room that reports one message on mount.
function Room() {
  const arrivals = useDockArrivals();
  useEffect(() => {
    arrivals?.arrived({ author: AUTHOR, text: 'gg' });
  }, [arrivals]);
  return <p>room</p>;
}

it('keeps an author’s first 10 characters as a part of their own, the whole name as tooltip', () => {
  render(<ChatDock chat={<Room />} phone bar="line" callId={null} />);
  const bar = screen.getByTestId('chat-bar');
  expect(bar.querySelector('.sk-chat-bar-name')?.textContent).toBe('Maximilian');
  expect(bar.querySelector('.sk-chat-bar-newest')?.getAttribute('title')).toBe(AUTHOR);
  expect(bar.textContent).toBe(`Chat · ${AUTHOR}: gg 1 unread`);
  expect(bar.getAttribute('aria-label')).toBe(`Chat · ${AUTHOR}: gg 1 unread`);
});
