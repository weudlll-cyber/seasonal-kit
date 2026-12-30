/**
 * @file   showcase/bench/fixtureRecorder.ts
 * @brief  The few lines a game copies to let its played match record its screens (K319): the fixture game's.
 *
 * Responsibility: `FIXTURE_RECORDER` is the registration a game gives `playMatch` as `screens`: for each screen name its
 *                 reader (asks the page for the screen's props and state, `undefined` where the screen is not shown) and
 *                 `names`, the real names of the people, which the recorder replaces with "Player N". The page side is
 *                 `globalThis.__fixtureGame` (./fixtureGame.tsx). The same registration is the example in docs/HANDBOOK.md
 *                 "The screen bench".
 * Depends on:     ../../src/testing
 * Used by:        ../benchRecorder.spec.ts
 * Source:         new in the kit (K319).
 */
import type { RecordedScreen, ScreenReader, ScreenRecorder } from '../../src/testing/index.js';

// What the game's page offers its recorder (./fixtureGame.tsx).
interface Store {
  read(screen: string): RecordedScreen | undefined;
  names(): string[];
}

const reader =
  (screen: string): ScreenReader =>
  (page) =>
    page.evaluate(
      (name) => (globalThis as { __fixtureGame?: Store }).__fixtureGame?.read(name),
      screen,
    );

export const FIXTURE_RECORDER: ScreenRecorder = {
  screens: { 'fixture-lobby': reader('fixture-lobby'), 'fixture-round': reader('fixture-round') },
  names: (page) =>
    page.evaluate(() => (globalThis as { __fixtureGame?: Store }).__fixtureGame?.names() ?? []),
};
