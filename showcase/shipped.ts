/**
 * @file   showcase/shipped.ts
 * @brief  The shipped files for a spec's own page: the built fit modules as one script (no server).
 *
 * Depends on: node:fs, dist/ (built)
 * Source:     showcase/testing.spec.ts at aab8825 (moved, so a second spec can use it).
 */
import { readFileSync } from 'node:fs';

// The shipped fit and the kit's own class, on a page of their own.
export const shipped = (file: string): string =>
  readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

// A built module as plain script text: the page has no server, so its import lines go and its
// exports with them (fit.js reads its parts from the modules listed below, v0.60.0).
const asOneScript = (file: string): string =>
  shipped(file)
    .replace(/^(import|export \{).*$/gm, '')
    .replace(/^export /gm, '');

// What dist/fit.js reads, in the order it needs: the scroll marks, the page's fit, the view's marks.
export const FIT_MODULES = [
  'dist/react/scrollingMark.js',
  'dist/scrollFloor.js',
  'dist/refit.js',
  'dist/wholeRowsRoom.js',
  'dist/wholeRowsCut.js',
  'dist/scrollStrip.js',
  'dist/scrollLimit.js',
  'dist/scrollMore.js',
  'dist/fitInner.js',
  'dist/fitScroll.js',
  'dist/fitPage.js',
  'dist/viewMarks.js',
  'dist/fitGiveWay.js',
  'dist/fitParts.js',
  'dist/fitClip.js',
  'dist/fitMeasure.js',
  'dist/fitGrow.js',
  'dist/fitMemory.js',
  'dist/fitSettle.js',
  'dist/fitFollow.js',
  'dist/fit.js',
];

// The fit's modules as the text of one module script.
export const fitScript = (): string => FIT_MODULES.map(asOneScript).join('\n');
