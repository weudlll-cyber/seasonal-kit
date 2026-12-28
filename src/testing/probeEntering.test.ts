// @vitest-environment jsdom
/**
 * @file   src/testing/probeEntering.test.ts
 * @brief  The probe does not judge a part while it, or one of its ancestors, is still entering (K283).
 *
 * Responsibility: `shown` says no for a part whose own or an ancestor's animation or transition runs
 *                 and ends (a plaque that slides in while it fades in); one that stays half-transparent
 *                 or outside for good has no such animation and is judged; one that repeats for ever,
 *                 or that a scroll drives, does not hold the judging back. The page's animations are
 *                 stated by the test.
 * Depends on:     vitest, jsdom
 * Source:         new in the kit (K283: Cases' owner plaque, flagged as cut from t=30 to 200 ms).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { BASE } from './probeBase.js';

let plaque: HTMLElement;
let card: HTMLElement;

beforeEach(() => {
  card = document.createElement('div');
  plaque = document.createElement('span');
  card.append(plaque);
  document.body.append(card);
  // jsdom has no layout and no `checkVisibility`: the plaque is a visible 40 x 20 box.
  Object.assign(plaque, {
    checkVisibility: () => true,
    getBoundingClientRect: () => ({ width: 40, height: 20 }),
  });
});

afterEach(() => {
  Reflect.deleteProperty(document, 'getAnimations');
  document.body.replaceChildren();
});

// An animation of `target` with its state and end time; the document's own timeline unless given one.
function motion(
  target: Element,
  over: { endTime?: number; timeline?: object | null; playState?: string } = {},
): Animation {
  const { endTime = 200, timeline = { currentTime: 0 }, playState = 'running' } = over;
  return {
    playState,
    pending: false,
    timeline,
    effect: { target, getComputedTiming: () => ({ endTime }) },
  } as unknown as Animation;
}
const states = (list: () => Animation[]): void => {
  Object.assign(document, { getAnimations: list });
};

describe('shown, while a part is entering (K283)', () => {
  it('is no for a part whose own animation runs and ends', () => {
    states(() => [motion(plaque)]);
    expect(BASE.shown(plaque)).toBe(false);
  });

  it('is no for a part whose ancestor runs one: the card slides in, its plaque with it', () => {
    states(() => [motion(card)]);
    expect(BASE.shown(plaque)).toBe(false);
  });

  it('is yes for a part of which neither it nor an ancestor moves, or once the motion has ended', () => {
    const elsewhere = document.createElement('p');
    document.body.append(elsewhere);
    states(() => [motion(elsewhere)]);
    expect(BASE.shown(plaque)).toBe(true);
    states(() => [motion(plaque, { playState: 'finished' })]);
    expect(BASE.shown(plaque)).toBe(true);
  });

  it('is yes for a part that stays so for good: one that repeats for ever or a scroll drives is no entrance', () => {
    states(() => [
      motion(plaque, { endTime: Infinity }),
      motion(card, { timeline: { source: document.body } }),
    ]);
    expect(BASE.shown(plaque)).toBe(true);
  });

  it('is judged as before where the page cannot list its animations', () => {
    expect(BASE.shown(plaque)).toBe(true);
  });
});
