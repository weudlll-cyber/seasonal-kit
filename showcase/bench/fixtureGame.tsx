/**
 * @file   showcase/bench/fixtureGame.tsx
 * @brief  The fixture game that proves the bench's game recorder end to end (K319): two screens, a lobby and a round.
 *
 * Responsibility: `?screen=fixture-game[&phase=lobby|round|final]` is a small game as a game's page is: its store (the
 *                 phase and the players' names, `globalThis.__fixtureGame`) says which screen is shown, the lobby (the
 *                 docked column) or the round and the final (the docked list with a held own row, the same screen twice).
 *                 The phase changes by the event `fixture-phase`, as a match the script starts would change it, and the
 *                 page's `data-sk-phase` follows. `read(screen)` is what the game's recorder asks for: the props of the screen
 *                 if it is shown, and the store's players, whose names are real here. `FIXTURE_MOUNTS` is what the game
 *                 exports for the bench: one function for each screen, the recording in, the element out. The names are in
 *                 the state only, never drawn, so the live screen and the one drawn from a recording (where the names are
 *                 stand-ins) are the same pixels. Never shipped.
 * Depends on:     react, ../DockFootScreen, ./benchDefaults, ./benchScreens, ../../src/testing/recording
 * Used by:        ../main.tsx, ./BenchScreen.tsx, ./fixtureRecorder.ts, ../benchRecorder.spec.ts
 * Source:         new in the kit (K319).
 */
import { useEffect, useLayoutEffect, useState, type ReactElement } from 'react';

import type { ScreenMount } from '../../src/testing/recording.js';
import { DockColumnScreen, HeldListScreen } from '../DockFootScreen.js';
import { DEFAULT_COLUMN, DEFAULT_HELD } from './benchDefaults.js';
import { columnOf, heldOf } from './benchScreens.js';

type Phase = 'lobby' | 'round' | 'final';

/** The names of the people in the match: real ones, which a recording must never hold. */
const PLAYERS: readonly string[] = ['Alice Example', 'Bob Example'];

export const FIXTURE_MOUNTS: Readonly<Record<string, ScreenMount<ReactElement>>> = {
  'fixture-lobby': (r) => <DockColumnScreen {...columnOf(r.props)} />,
  'fixture-round': (r) => <HeldListScreen {...heldOf(r.props)} />,
};

const screenOf = (phase: Phase): string => (phase === 'lobby' ? 'fixture-lobby' : 'fixture-round');

export function FixtureGame(): ReactElement {
  const asked = new URLSearchParams(window.location.search).get('phase');
  const [phase, setPhase] = useState<Phase>(
    asked === 'round' || asked === 'final' ? asked : 'lobby',
  );
  useEffect(() => {
    const on = (event: Event): void => {
      setPhase((event as CustomEvent<Phase>).detail);
    };
    document.addEventListener('fixture-phase', on);
    return () => {
      document.removeEventListener('fixture-phase', on);
    };
  }, []);
  // What the game's recorder asks: the screen's props and the store's players, or nothing where the screen is not shown.
  useLayoutEffect(() => {
    document.documentElement.dataset['skPhase'] = phase;
    Reflect.set(globalThis, '__fixtureGame', {
      names: () => PLAYERS,
      read: (screen: string) =>
        screen === screenOf(phase)
          ? {
              props: phase === 'lobby' ? DEFAULT_COLUMN : DEFAULT_HELD,
              state: { players: PLAYERS },
            }
          : undefined,
    });
  }, [phase]);
  return phase === 'lobby' ? (
    <DockColumnScreen {...DEFAULT_COLUMN} />
  ) : (
    <HeldListScreen {...DEFAULT_HELD} />
  );
}
