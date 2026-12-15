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
import { type RefCallback } from 'react';
export declare function useLongWords(): RefCallback<HTMLElement>;
