/**
 * @file   showcase/captureScreens.ts
 * @brief  The showcase's screens for `capture`, and the map from source files to the screens that show them.
 *
 * Responsibility: `SHOWCASE_SCREENS` is the set of pictures the author opens before a merge and a release:
 *                 the start card in the dock and the result page (`/`, `/?screen=page-result`), the frameless parts,
 *                 the figures, the block screens, the low strip and the full header, at the five viewports of
 *                 the owner's brief (`SHOWCASE_SIZES`, ./screens), in both colour schemes; the shared screen is
 *                 also taken embedded in the website's frame. `SCREEN_MAP` says which source files only some
 *                 of those screens show, so `capture` can take just those for a branch's changed files
 *                 (`screensFor`, src/testing/captureMap.ts): a file in no entry asks for every screen. An entry
 *                 is added only where a change to the file was taken and showed on those screens alone
 *                 (docs/tools/capture-compare.md, "The map").
 * Depends on:     @playwright/test (types), ../src/testing/capture, ../src/testing/captureMap, ./screens
 * Source:         new in the kit (test tools, step 2); the screens are those of `showcase.spec.ts`,
 *                 `blocksPictures.spec.ts` and `figures.spec.ts`.
 */
import type { Page } from '@playwright/test';

import type { CaptureScreen } from '../src/testing/capture.js';
import type { MapEntry } from '../src/testing/captureMap.js';
import type { Size } from '../src/testing/screens.js';
import { settled, VIEWPORTS } from './screens.js';

export const SHOWCASE_SIZES: readonly Size[] = VIEWPORTS.map(({ width, height }) => ({
  width,
  height,
}));

// A screen of the showcase by its address; the page is settled (fonts in, the headers measured) when it opens.
const at =
  (url: string) =>
  async (page: Page): Promise<void> => {
    await page.goto(url);
    await settled(page);
  };

export const screen = (name: string, url: string): CaptureScreen => ({ name, open: at(url) });

export const SHOWCASE_SCREENS: readonly CaptureScreen[] = [
  screen('start', '/'),
  screen('page-result', '/?screen=page-result'),
  screen('plain', '/?screen=plain'),
  screen('figures', '/?screen=figures'),
  // The help panel takes focus on mount and the page scrolls to it; where it stops depends on how far the layout
  // had come, so the picture is of the panel at the top of the window.
  { ...screen('blocks', '/?screen=blocks'), scrollTo: '.sk-help-panel' },
  screen('strip', '/?screen=strip'),
  screen('full-header', '/?screen=full-header'),
  // The shared screen as the website frames it, and alone.
  {
    name: 'shared',
    open: at('/?screen=shared&standalone=1'),
    openEmbedded: at('/?screen=shared'),
  },
];

export const SCREEN_MAP: readonly MapEntry[] = [
  // What is not code of a screen shows on no screen.
  { files: ['docs/**', 'tests/**', '*.md', '.github/**', '.work/**', 'scripts/**'], screens: [] },
  // Taken: an outline rule added to this file showed on `plain` only (8 of 90 pictures, 4 sizes × 2 schemes).
  { files: ['css/plain.css'], screens: ['plain'] },
];
