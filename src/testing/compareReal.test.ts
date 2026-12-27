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

describe('the real shell and git', () => {
  it('give exit codes, git output and git errors', { timeout: 60_000 }, async () => {
    const real = realDeps(() => undefined);
    const here = tmpdir();
    expect(await real.exec('node -e "process.exit(3)"', here, {})).toBe(3);
    expect(
      await real.exec('node -e "process.exit(Number(process.env.SK_TEST_CODE))"', here, {
        SK_TEST_CODE: '0',
      }),
    ).toBe(0);
    expect(real.git(['--version'], here)).toContain('git version');
    expect(() => real.git(['no-such-command'], here)).toThrow('git no-such-command failed');
  });

  // Starting and ending a real shell and node takes longer than 5 s on a loaded machine.
  it('stop only what it started', { timeout: 60_000 }, async () => {
    const real = realDeps(() => undefined);
    // The process is started inside `exec` before it returns: stopping at once ends it, and nothing else.
    const waiting = real.exec('node -e "setTimeout(() => {}, 60000)"', tmpdir(), {});
    stopStarted();
    expect(await waiting).not.toBe(0);
    stopStarted();
  });
});
