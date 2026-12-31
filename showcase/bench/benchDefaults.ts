/**
 * @file   showcase/bench/benchDefaults.ts
 * @brief  What the two bench proof screens show when nobody gives them anything: their live props.
 *
 * Responsibility: the numbers `?screen=dock-foot&held=1` and `?screen=dock-foot` are drawn from. The checked-in
 *                 recordings (`showcase/recordings/*.json`) say the same, and tests/bench-recording.test.ts reads that
 *                 they do, so a screen drawn from its recording is the live screen and not a near copy of it.
 * Depends on:     nothing
 * Used by:        ../DockFootScreen.tsx, ./benchScreens.ts, tests/bench-recording.test.ts
 * Source:         new in the kit (K308); the numbers are those of DockFootScreen.tsx before the bench.
 */

/** A docked screen with one list and the viewer's own row below its foot (`?screen=dock-foot&held=1`). */
export interface HeldProps {
  readonly rows: number;
  /** The own row, counted from 1. */
  readonly own: number;
  readonly rowHeight: number;
  readonly boxHeight: number;
  readonly boxWidth: number;
  /** The height of the text that follows the list. */
  readonly after: number;
}

/** A docked screen with a list inside its column and one reaching below it (`?screen=dock-foot`). */
export interface ColumnProps {
  readonly inside: number;
  readonly reach: number;
  readonly rowHeight: number;
  readonly boxHeight: number;
  readonly boxWidth: number;
}

export const DEFAULT_HELD: HeldProps = {
  rows: 12,
  own: 6,
  rowHeight: 30,
  boxHeight: 120,
  boxWidth: 300,
  after: 400,
};

export const DEFAULT_COLUMN: ColumnProps = {
  inside: 8,
  reach: 40,
  rowHeight: 30,
  boxHeight: 120,
  boxWidth: 300,
};
