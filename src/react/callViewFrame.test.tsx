// @vitest-environment jsdom
/**
 * @file   src/react/callViewFrame.test.tsx
 * @brief  The security attributes of the two call frames are the same, and exactly today's (M10, 2026-12-26).
 *
 * Responsibility: the linked call's frame and the shared call's frame, each rendered by its slot, carry the same
 *                 `sandbox`, `allow`, `referrerpolicy` and `title`, pinned here to the literal values (a change of one
 *                 of them is a decision, K17 and K44, not an edit): the chat's sandbox and the popups that leave it,
 *                 `autoplay; fullscreen` and nothing more, the origin only, titled "Call".
 * Depends on:     vitest, jsdom, @testing-library/react
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CallSlotBox } from './CallSlotBox.js';
import { SharedCallSlot } from './SharedCall.js';

afterEach(cleanup);

const WANTED = {
  sandbox:
    'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox',
  allow: 'autoplay; fullscreen',
  referrerpolicy: 'strict-origin',
  title: 'Call',
  class: 'sk-call-frame',
};

const attributesOf = (frame: HTMLElement): Record<string, string | null> => ({
  sandbox: frame.getAttribute('sandbox'),
  allow: frame.getAttribute('allow'),
  referrerpolicy: frame.getAttribute('referrerpolicy'),
  title: frame.getAttribute('title'),
  class: frame.getAttribute('class'),
});

describe('the call view’s frame', () => {
  it('is sandboxed, allowed and referred exactly so in the linked call’s slot', () => {
    render(<CallSlotBox callId={7} phone={false} />);
    expect(attributesOf(screen.getByTestId('call-frame'))).toEqual(WANTED);
  });

  it('is sandboxed, allowed and referred exactly so in the shared call’s slot', () => {
    render(<SharedCallSlot phone={false} onCall={vi.fn()} />);
    expect(attributesOf(screen.getByTestId('shared-call-frame'))).toEqual(WANTED);
  });
});
