/**
 * @file   src/testing/sweepProgress.ts
 * @brief  A sweep that says where it is, at least once a minute (v0.69.0).
 *
 * Responsibility: `startProgress` writes one line on a timer, whatever the walk is doing: the part, the look it is in
 *                 (screen, window size, root font and theme) and the seconds since it began. A run that hangs, or
 *                 is cancelled by its runner, shows in its log where it was: the line before the silence names the
 *                 look. The timer is the event loop's, so it also fires while the walk waits on a page that never
 *                 answers; it does not keep the process alive. `stop` ends it.
 * Used by:        ./sweep
 * Source:         new in the kit (night chain of 2026-12-29, piece 3).
 */

/** One minute: the longest silence of a walk. */
export const PROGRESS_EVERY_MS = 60_000;

export interface Progress {
  /** The look the walk is in now, named as its findings are. */
  readonly at: (where: string) => void;
  readonly stop: () => void;
}

/**
 * @param part     the part the process walks (`i/n`), or `all`
 * @param say      where a line goes
 * @param everyMs  the longest time between two lines
 * @param clock    milliseconds, as `Date.now` gives them
 */
export function startProgress(
  part: string,
  say: (line: string) => void,
  everyMs = PROGRESS_EVERY_MS,
  clock: () => number = Date.now,
): Progress {
  const began = clock();
  let where = 'starting';
  const line = (): void => {
    say(
      `sweep progress: part ${part}, ${where}, ${String(Math.round((clock() - began) / 1000))} s`,
    );
  };
  const timer = setInterval(line, everyMs);
  timer.unref();
  return {
    at: (look) => {
      where = look;
    },
    stop: () => {
      clearInterval(timer);
    },
  };
}
