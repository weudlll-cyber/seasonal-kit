/**
 * @file   tests/knip.test.ts
 * @brief  knip stays a nightly report (K151, v0.56.0): its configs know the entry points nothing
 *         imports, and its workflows never fail and never run for a change.
 *
 * Responsibility: the kit's knip.json names the source of every package.json `exports` and `bin`
 *                 entry (so the public API is never reported) and says lefthook is used (by
 *                 lefthook.yml, not by an import); the games' template (docs/templates/knip.json)
 *                 knows load tests, dev stubs, scripts and tools, the e2e configs with their setup
 *                 and teardown, lefthook and the pino-pretty transport; the template workflow and
 *                 the kit's copy start only by hand or on a schedule and pass `--no-exit-code` to
 *                 every knip run; knip is pinned exactly.
 * Source:         new in the kit.
 */
import { describe, expect, it } from 'vitest';

import { readText as read, triggersOf } from './workflowText.js';

interface Knip {
  entry?: string[];
  lefthook?: boolean;
  ignoreDependencies?: string[];
  workspaces?: Record<string, { entry?: string[] }>;
}

const own = JSON.parse(read('knip.json')) as Knip;
const template = JSON.parse(read('docs/templates/knip.json')) as Knip;
const pkg = JSON.parse(read('package.json')) as {
  exports: Record<string, string | { default: string }>;
  bin: Record<string, string>;
  devDependencies: Record<string, string>;
};

// dist/x/y.js is compiled from src/x/y.ts (or .tsx).
const sourceOf = (built: string): string =>
  built.replace(/^\.\/dist\//, 'src/').replace(/\.js$/, '');

describe('the kit’s knip.json', () => {
  it('names the source of every exported entry and command, so the public API is never reported', () => {
    const built = [
      ...Object.values(pkg.exports).flatMap((target) =>
        typeof target === 'string' ? [] : [target.default],
      ),
      ...Object.values(pkg.bin),
    ];
    expect(built.length).toBeGreaterThan(5);
    for (const file of built) {
      // A command that is a plain script of the package (`tools/gate.mjs`) is its own source: its folder's `*.mjs`.
      if (!file.startsWith('./dist/')) {
        expect(own.entry, file).toContain(`${file.slice(2, file.lastIndexOf('/'))}/*.mjs`);
        continue;
      }
      const source = sourceOf(file);
      expect(own.entry, file).toContainEqual(
        expect.stringMatching(new RegExp(`^${source}\\.tsx?$`)),
      );
    }
  });

  it('says lefthook is used: by lefthook.yml, which no import shows', () => {
    expect(own.lefthook).toBe(true);
    expect(read('lefthook.yml')).toContain('pre-commit:');
  });
});

describe('the games’ knip.json template', () => {
  const entries = Object.values(template.workspaces ?? {}).flatMap((w) => w.entry ?? []);

  it('knows the entry points nothing imports', () => {
    for (const kind of ['load/', 'src/dev/', 'scripts/', 'tools/', 'e2e/**/*.config.ts']) {
      expect(
        entries.some((e) => e.includes(kind)),
        kind,
      ).toBe(true);
    }
    expect(entries.some((e) => /global\{Setup,Teardown/.test(e))).toBe(true);
    expect(template.lefthook).toBe(true);
    // Pino loads its pretty transport by name, never by import.
    expect(template.ignoreDependencies).toContain('pino-pretty');
  });
});

// The kit's own nightly knip.yml is gone (K272): knip is a gate of the pull request and counted in the nightly stock
// (tests/quality-gates.test.ts). The games' template stays a nightly report until each game adopts the gates.
describe('the template workflow docs/templates/knip.yml', () => {
  const text = read('docs/templates/knip.yml');

  it('starts only by hand or nightly, and reports without failing', () => {
    const triggers = triggersOf(text);
    expect([...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1])).toEqual([
      'workflow_dispatch',
      'schedule',
    ]);
    const runs = [...text.matchAll(/pnpm exec knip[^\n]*/g)].map((m) => m[0]);
    expect(runs.length).toBeGreaterThan(0);
    for (const run of runs) expect(run).toContain('--no-exit-code');
    expect(text).toContain('permissions:\n  contents: read\n');
  });
});

describe('knip itself', () => {
  it('is a development dependency, pinned exactly', () => {
    expect(pkg.devDependencies['knip']).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
