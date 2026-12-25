/**
 * @file   src/testing/sweepLines.test.ts
 * @brief  The sweep's report lines for the probe's answer (v0.60.3 adds two kinds).
 *
 * Responsibility: nothing found is no line; each kind of finding is one line named for its kind, and the
 *                 probe's own words for what still moved (`moving`) stand as they are.
 * Depends on:     vitest
 */
import { describe, expect, it } from 'vitest';

import type { Probe } from './probe.js';
import { linesOf } from './sweepLines.js';

const none: Probe = {
  hScroll: false,
  outside: [],
  cut: [],
  smallTargets: [],
  overlaps: [],
  clippedFits: [],
  fitScrolls: [],
  fixedOverlaps: [],
  collapsedFits: [],
  signOverlaps: [],
  signJumps: [],
  signWords: [],
  coveredParts: [],
  emptyPanels: [],
  twinRows: [],
  shortBlocks: [],
  moving: [],
  textSizes: [],
};

describe('linesOf', () => {
  it('is empty where the probe found nothing', () => {
    expect(linesOf(none)).toEqual([]);
  });

  it('names fixed parts that lie over one another and what still moved', () => {
    const lines = linesOf({
      ...none,
      fixedOverlaps: ['main: header lies over section by 43 px'],
      moving: ['still moving after 2 s: li.row'],
    });
    expect(lines).toEqual([
      'fixed parts over one another: main: header lies over section by 43 px',
      'still moving after 2 s: li.row',
    ]);
  });

  it('names the older kinds as before', () => {
    expect(linesOf({ ...none, hScroll: true, clippedFits: ['a cuts b'] })).toEqual([
      'the page scrolls sideways',
      'clipped fitted root: a cuts b',
    ]);
  });
});
