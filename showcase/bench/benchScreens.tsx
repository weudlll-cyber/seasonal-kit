/**
 * @file   showcase/bench/benchScreens.tsx
 * @brief  The screens the bench can draw from a recording, by the name a recording gives them (K308, K319).
 *
 * Responsibility: `BENCH_SCREENS` maps a recording's `screen` to its mount: the contract a game meets as well
 *                 (`ScreenMount`, src/testing/recording.ts), one function for a screen, the recording in, the element out.
 *                 A mount reads the numbers it needs from the recording's props (a prop that is missing or not a number
 *                 is an error that names it). The kit's own two proof screens are here: the docked list with a held own
 *                 row, and the docked column with a list reaching below it (../DockFootScreen.tsx); the fixture game's
 *                 mounts (./fixtureGame.tsx) are added by ./BenchScreen.tsx, as a real game's would be. A screen is added
 *                 when a recording of it is checked in or written by a played match, and a spec compares its picture with the
 *                 live screen's (../bench.spec.ts, ../benchRecorder.spec.ts). Never shipped.
 * Depends on:     ../DockFootScreen, ./benchDefaults, ../../src/testing/recording
 * Used by:        ./BenchScreen.tsx, ./fixtureGame.tsx
 * Source:         new in the kit (K308).
 */
import type { ReactElement } from 'react';

import type { Recording, ScreenMount } from '../../src/testing/recording.js';
import { DockColumnScreen, HeldListScreen } from '../DockFootScreen.js';
import type { ColumnProps, HeldProps } from './benchDefaults.js';

type Props = Recording['props'];

// One number of a recording's props.
export function num(props: Props, key: string): number {
  const value = props[key];
  if (typeof value !== 'number') throw new Error(`props.${key} is not a number`);
  return value;
}

// One text of a recording's props, which is one of `allowed`.
export function oneOf<T extends string>(props: Props, key: string, allowed: readonly T[]): T {
  const value = props[key];
  const found = allowed.find((a) => a === value);
  if (found === undefined) throw new Error(`props.${key} is not one of ${allowed.join(', ')}`);
  return found;
}

export const heldOf = (p: Props): HeldProps => ({
  rows: num(p, 'rows'),
  own: num(p, 'own'),
  rowHeight: num(p, 'rowHeight'),
  boxHeight: num(p, 'boxHeight'),
  boxWidth: num(p, 'boxWidth'),
  after: num(p, 'after'),
});

export const columnOf = (p: Props): ColumnProps => ({
  inside: num(p, 'inside'),
  reach: num(p, 'reach'),
  rowHeight: num(p, 'rowHeight'),
  boxHeight: num(p, 'boxHeight'),
  boxWidth: num(p, 'boxWidth'),
});

export const BENCH_SCREENS: Readonly<Record<string, ScreenMount<ReactElement>>> = {
  'held-list': (r) => <HeldListScreen {...heldOf(r.props)} />,
  'dock-column': (r) => <DockColumnScreen {...columnOf(r.props)} />,
};
