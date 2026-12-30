/**
 * @file   showcase/bench/BenchScreen.tsx
 * @brief  The screen bench's renderer: `?screen=bench&recording=<name>[&font=<px>]` draws a screen from a recording (K308).
 *
 * Responsibility: reads `showcase/recordings/<name>.json` (bundled at build, so a page that asks for one loads nothing
 *                 more), checks it (./recording), and mounts the screen it names (./benchScreens) with the props it
 *                 holds. The window and the pixel ratio are the page's own, so a spec or `capture` gives them as it does
 *                 for any screen; `font` sets the root font the way a person's browser setting does (the style on the
 *                 root and the event the fit hears). A recording that cannot be drawn shows one line saying why, never a
 *                 blank page. No timer, no request, no polling. Never shipped.
 * Depends on:     ../../src/index (ROOT_FONT_EVENT), ./benchScreens, ./recording
 * Used by:        ../main.tsx, ../bench.spec.ts
 * Source:         new in the kit (K308).
 */
import { useLayoutEffect, type ReactElement } from 'react';

import { ROOT_FONT_EVENT } from '../../src/index.js';
import { BENCH_SCREENS } from './benchScreens.js';
import { parseRecording, type Recording } from './recording.js';

// Every checked-in recording, by file name without the folder and the extension.
const FILES = import.meta.glob<unknown>('../recordings/*.json', { eager: true, import: 'default' });

function recordingNamed(name: string): Recording {
  const raw = FILES[`../recordings/${name}.json`];
  if (raw === undefined) throw new Error(`no recording named "${name}"`);
  return parseRecording(raw, name);
}

/** The screen of a recording, or one line saying why it cannot be drawn. */
function drawn(name: string): ReactElement {
  try {
    const recording = recordingNamed(name);
    const render = BENCH_SCREENS[recording.screen];
    if (render === undefined)
      throw new Error(`${name}: no bench screen named "${recording.screen}"`);
    return render(recording.props);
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
  return drawn(query.get('recording') ?? '');
}
