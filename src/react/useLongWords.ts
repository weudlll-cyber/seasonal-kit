/**
 * @file   src/react/useLongWords.ts
 * @brief  React hook: a result breaks inside a word only where a word is longer than its line
 *         (v0.64.0, K177).
 *
 * Responsibility: css/frames.css wraps the result's text at spaces (`break-word`), so a name moves to
 *                 the next line whole. `break-word` cannot shrink a flex item or a table column under
 *                 its longest word, so a single word longer than its line would run wide there: this
 *                 hook sees that (a part of the result wider inside than it is) and marks the result
 *                 `data-sk-wide`, which lets it break anywhere. It looks again when the result's
 *                 size or content changes and after a fit or a font load (../refit), each time
 *                 without the mark first, so it goes when the word does. Without a ResizeObserver
 *                 (a test's DOM) nothing is marked.
 * Used by:        ./ResultFrame
 * Depends on:     react, ../refit
 * Source:         new in the kit (BACKLOG 162).
 */
import { useCallback, type RefCallback } from 'react';

import { runsOver } from '../px.js';
import { afterFit } from '../refit.js';

const PARTS = '.sk-result-first, .sk-result-reveal, .sk-result-places, .sk-result-middle';

// Whether the result, or a part of it, holds something wider than itself.
const runsWide = (result: HTMLElement): boolean =>
  [result, ...result.querySelectorAll<HTMLElement>(`${PARTS}, .sk-result-more`)].some((part) =>
    runsOver(part.scrollWidth, part.clientWidth),
  );

function watch(result: HTMLElement): (() => void) | undefined {
  if (typeof ResizeObserver === 'undefined') return undefined;
  const look = (): void => {
    delete result.dataset['skWide'];
    if (runsWide(result)) result.dataset['skWide'] = '';
  };
  const sizes = new ResizeObserver(look);
  // The outer width: what the mark changes is the inside.
  sizes.observe(result, { box: 'border-box' });
  const content = new MutationObserver(look);
  content.observe(result, { childList: true, subtree: true, characterData: true });
  const stopRefit = afterFit(result, look);
  look();
  return () => {
    stopRefit();
    sizes.disconnect();
    content.disconnect();
    delete result.dataset['skWide'];
  };
}

export function useLongWords(): RefCallback<HTMLElement> {
  return useCallback(
    (result: HTMLElement | null) => (result === null ? undefined : watch(result)),
    [],
  );
}
