/**
 * @file   showcase/bench/BenchScreen.tsx
 * @brief  The screen bench's renderer: `?screen=bench&recording=<name>[&font=<px>]` draws a screen from a recording (K308).
 *
 * Responsibility: reads `showcase/recordings/<name>.json` (bundled at build, so a page that asks for one loads nothing
 *                 more), or with `recording=inline` the one a spec set as `globalThis.__skBenchRecording` before the page
 *                 loaded (a recording a played match wrote, K319), checks it (src/testing/recording), and mounts the screen
 *                 it names with the mount the game exports for it (`ScreenMount`: the recording in, the element out;
 *                 ./benchScreens, ./fixtureGame). The window and the pixel ratio are the page's own, so a spec or `capture` gives them as it does
 *                 for any screen; `font` sets the root font the way a person's browser setting does (the style on the
 *                 root and the event the fit hears); `frame=fitted|plain` puts the screen into a fitted frame or onto a plain
 *                 scrolling page (./BlockFrame, K322). A recording that cannot be drawn shows one line saying why, never a
 *                 blank page. No timer, no request, no polling. Never shipped.
 * Depends on:     ../../src/index (ROOT_FONT_EVENT), ./benchScreens, ./blockScreens, ./BlockFrame, ./fixtureGame,
 *                 ../../src/testing/recording
 * Used by:        ../main.tsx, ../bench.spec.ts
 * Source:         new in the kit (K308).
 */
import { useLayoutEffect, type ReactElement } from 'react';

import { ROOT_FONT_EVENT } from '../../src/index.js';
import { BENCH_SCREENS } from './benchScreens.js';
import { BLOCK_MOUNTS } from './blockScreens.js';
import { BlockFrame, frameOf } from './BlockFrame.js';
import { parseRecording, type Recording, type ScreenMount } from '../../src/testing/recording.js';
import { FIXTURE_MOUNTS } from './fixtureGame.js';

// Every checked-in recording, by file name without the folder and the extension.
const FILES = import.meta.glob<unknown>('../recordings/*.json', { eager: true, import: 'default' });

// The screens the bench can draw: its own two, and the fixture game's, which it exports as a real game exports its own.
const MOUNTS: Readonly<Record<string, ScreenMount<ReactElement>>> = {
  ...BENCH_SCREENS,
  ...BLOCK_MOUNTS,
  ...FIXTURE_MOUNTS,
};

// `?recording=inline` is a recording a played match wrote, handed to the page before it loads (a spec's init script sets
// `globalThis.__skBenchRecording`): no request, no file read in the page.
const INLINE = 'inline';

function recordingNamed(name: string): Recording {
  const raw: unknown =
    name === INLINE
      ? Reflect.get(globalThis, '__skBenchRecording')
      : FILES[`../recordings/${name}.json`];
  if (raw === undefined) throw new Error(`no recording named "${name}"`);
  return parseRecording(raw, name);
}

/** The screen of a recording, or one line saying why it cannot be drawn. */
function drawn(name: string): ReactElement {
  try {
    const recording = recordingNamed(name);
    const mount = MOUNTS[recording.screen];
    if (mount === undefined)
      throw new Error(`${name}: no bench screen named "${recording.screen}"`);
    return mount(recording);
  } catch (error) {
    return <p data-sk-bench-error>{error instanceof Error ? error.message : String(error)}</p>;
  }
}

export function BenchScreen(): ReactElement {
  const query = new URLSearchParams(window.location.search);
  const font = Number(query.get('font') ?? '0');
  useLayoutEffect(() => {
    if (Number.isFinite(font) && font > 0) {
      document.documentElement.style.fontSize = `${String(font)}px`;
      document.dispatchEvent(new CustomEvent(ROOT_FONT_EVENT, { detail: { fontSize: font } }));
    }
  }, [font]);
  const screen = drawn(query.get('recording') ?? '');
  // `frame=fitted|plain` (K322): the screen in a fitted frame or on a plain scrolling page (./BlockFrame); no frame, as it is.
  const frame = frameOf(query.get('frame'));
  return frame === null ? screen : <BlockFrame frame={frame}>{screen}</BlockFrame>;
}
