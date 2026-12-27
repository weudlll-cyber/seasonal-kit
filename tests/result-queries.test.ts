/**
 * @file   tests/result-queries.test.ts
 * @brief  The widths the result spec assumes are the ones css/frames.css has.
 *
 * Responsibility: ../showcase/resultBox.spec.ts decides from `GROWS` and `HEAD_ONE_COLUMN_REM`
 *                 (../showcase/resultQueries.ts) whether the first part may grow and whether it is
 *                 bounded; the container queries of css/frames.css that those numbers stand for are
 *                 read from the file and must have exactly them.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (audit 2026-12-26, 06-14).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { GROWS, HEAD_ONE_COLUMN_REM } from '../showcase/resultQueries.js';

const css = readFileSync(new URL('../css/frames.css', import.meta.url), 'utf8').replaceAll(
  '\r\n',
  '\n',
);

describe('the result frame’s container queries', () => {
  it('let the first part grow under the widths GROWS names', () => {
    const { narrow, mid, midOver, wide, wideOver } = GROWS;
    expect(css).toContain(
      `@container sk-result (max-width: ${String(narrow)}rem) or ((max-width: ${String(mid)}rem) and ` +
        `(min-width: ${String(midOver)}px)) or\n  ((max-width: ${String(wide)}rem) and (min-width: ${String(wideOver)}px)) {\n  .sk-result-first {`,
    );
  });

  it('put the proof under the headline under HEAD_ONE_COLUMN_REM', () => {
    expect(css).toContain(
      `@container sk-result (max-width: ${String(HEAD_ONE_COLUMN_REM)}rem) {\n  .sk-result-head {`,
    );
  });
});
