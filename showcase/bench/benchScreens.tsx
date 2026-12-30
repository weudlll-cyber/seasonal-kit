/**
 * @file   showcase/bench/benchScreens.tsx
 * @brief  The screens the bench can draw from a recording, by the name a recording gives them (K308).
 *
 * Responsibility: `BENCH_SCREENS` maps a recording's `screen` to the component that draws it, reading the numbers it
 *                 needs from the recording's props (a prop that is missing or not a number is an error that names it).
 *                 A screen is added here when a recording of it is checked in and a spec compares its picture with the
 *                 live screen's (../bench.spec.ts). Two so far: the docked list with a held own row, and the docked
 *                 column with a list reaching below it (../DockFootScreen.tsx). Never shipped.
 * Depends on:     ../DockFootScreen, ./recording
 * Used by:        ./BenchScreen.tsx
 * Source:         new in the kit (K308).
 */
import type { ReactElement } from 'react';

import { DockColumnScreen, HeldListScreen } from '../DockFootScreen.js';
import type { Recording } from './recording.js';

type Props = Recording['props'];

// One number of a recording's props.
function num(props: Props, key: string): number {
  const value = props[key];
  if (typeof value !== 'number') throw new Error(`props.${key} is not a number`);
  return value;
}

export const BENCH_SCREENS: Readonly<Record<string, (props: Props) => ReactElement>> = {
  'held-list': (p) => (
    <HeldListScreen
      rows={num(p, 'rows')}
      own={num(p, 'own')}
      rowHeight={num(p, 'rowHeight')}
      boxHeight={num(p, 'boxHeight')}
      boxWidth={num(p, 'boxWidth')}
      after={num(p, 'after')}
    />
  ),
  'dock-column': (p) => (
    <DockColumnScreen
      inside={num(p, 'inside')}
      reach={num(p, 'reach')}
      rowHeight={num(p, 'rowHeight')}
      boxHeight={num(p, 'boxHeight')}
      boxWidth={num(p, 'boxWidth')}
    />
  ),
};
