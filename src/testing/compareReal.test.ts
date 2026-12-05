/**
 * @file   src/testing/compareReal.test.ts
 * @brief  The real dependencies of `sk-compare`: what a command that cannot start and a failing git
 *         call report (v0.53.0, K140).
 *
 * Responsibility: the failure paths of `realDeps` that the command's own tests, which use stand-in
 *                 dependencies, never reach.
 * Depends on:     vitest, node:os, node:path, ./compareReal
 * Source:         new in the kit (v0.53.0).
 */
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { realDeps, stopStarted } from './compareReal.js';

describe('realDeps', () => {
  it('reports a command that cannot start in its folder as exit code 1', async () => {
    const deps = realDeps(() => undefined);
    expect(await deps.exec('node --version', join(tmpdir(), 'sk-no-such-folder-v053'), {})).toBe(1);
    stopStarted();
  });

  it('names the failing git call and the first line of what git said', () => {
    const deps = realDeps(() => undefined);
    expect(() => deps.git(['rev-parse', '--verify', 'no-such-ref-v053'], tmpdir())).toThrow(
      /^git rev-parse failed: /,
    );
  });
});
