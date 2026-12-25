// @vitest-environment jsdom
/**
 * @file   src/testing/probeSteps.test.ts
 * @brief  A played match's probe can let the page go on inside every check that walks elements
 *         (BACKLOG 171).
 *
 * Responsibility: each of ./probe `checksOf` answers in steps (./probeBase `Steps`), but for the
 *                 two that ask one thing of the page; a check that answered at once would hold the
 *                 page for all of its elements.
 * Depends on:     vitest, jsdom, ./probe and its parts
 * Source:         new in the kit.
 */
import { expect, it } from 'vitest';

import { checksOf } from './probe.js';
import { BASE } from './probeBase.js';
import { BLOCKS } from './probeBlocks.js';
import { CLIPPED } from './probeClipped.js';
import { COVER } from './probeCover.js';
import { FIXED } from './probeFixed.js';
import { RULES } from './probeRules.js';
import { WHOLE } from './probeWhole.js';
import { SIGN } from './probeSign.js';
import { TARGETS } from './probeTargets.js';
import { TEXT } from './probeText.js';

// One page-wide question, and one query of the fit's own marks.
const AT_ONCE = ['fitScrolls', 'hScroll'];

it('answers in steps in every check that walks elements', () => {
  const rules = {
    ...RULES,
    ...TARGETS,
    ...TEXT,
    ...FIXED,
    ...SIGN,
    ...CLIPPED,
    ...COVER,
    ...WHOLE,
    ...BLOCKS,
  };
  const atOnce = Object.entries(checksOf(44, BASE, rules, {}))
    .filter(([, check]) => typeof (check() as { next?: unknown }).next !== 'function')
    .map(([name]) => name);
  expect(atOnce.sort()).toEqual(AT_ONCE);
});
