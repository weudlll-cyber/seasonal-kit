/**
 * @file   tests/gate-reason.test.ts
 * @brief  A gate whose tool could not run says why: the tool's exit and its own error, not an empty reason (K346).
 *
 * Responsibility: `runGate` of tools/gate.mjs, on a scratch project whose tool is a script that writes an error to
 *                 stderr and exits 134 (what Node does when it runs out of heap) and no report: the message of the
 *                 error carries the exit code and what the tool said. Mini Games' sonarjs gate failed with
 *                 "sonarjs could not run in <dir>: " and nothing after the colon (run 53022672218).
 * Depends on:     vitest, ../tools/gate.mjs, ../tools/gateSettings.mjs
 * Source:         new in the kit (K346).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runGate } from '../tools/gate.mjs';
import { readSettings } from '../tools/gateSettings.mjs';

let root = '';

// A package of the scratch project whose command writes `said` to stderr, nothing to stdout, and exits 134.
function fakeTool(pkg: string, bin: string): void {
  const folder = join(root, 'node_modules', pkg);
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, 'package.json'),
    JSON.stringify({ name: pkg, bin: { [bin]: 'bin.js' } }),
  );
  writeFileSync(
    join(folder, 'bin.js'),
    "process.stderr.write('FATAL ERROR: Reached heap limit - JavaScript heap out of memory\\n');\nprocess.exit(134);\n",
  );
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'sk-gate-reason-'));
  fakeTool('eslint', 'eslint');
  fakeTool('jscpd', 'jscpd');
  writeFileSync(join(root, '.jscpd.json'), JSON.stringify({ output: 'report' }));
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('a gate whose tool could not run', () => {
  it("gives the tool's exit code and its own error where it wrote no report to stdout", async () => {
    const settings = readSettings(root);
    const failure = await runGate('sonarjs', root, settings).catch((error: unknown) => error);
    expect(String(failure)).toContain('sonarjs could not run in');
    expect(String(failure)).toContain('exit code 134');
    expect(String(failure)).toContain('JavaScript heap out of memory');
  });

  it('says it too where the tool writes its report to a file and wrote none', async () => {
    const settings = readSettings(root);
    const failure = await runGate('jscpd', root, settings).catch((error: unknown) => error);
    expect(String(failure)).toContain('jscpd could not run in');
    expect(String(failure)).toContain('exit code 134');
  });
});
