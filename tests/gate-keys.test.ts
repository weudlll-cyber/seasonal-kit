/**
 * @file   tests/gate-keys.test.ts
 * @brief  The key of a finding of each gate stays the same when its lines move and changes when the finding does (K272).
 *
 * Responsibility: tools/gateKeys.mjs turns the JSON of knip, dependency-cruiser, jscpd, ESLint (the `sonarjs/` rules)
 *                 and stylelint into findings. For each: the same finding at other lines has the same key, another
 *                 finding another key; a cycle turned round, a copy re-indented and a message that names a line
 *                 are the same finding. Tools' own wording is taken from real reports of the pinned versions.
 * Source:         new in the kit (K272).
 */
import { describe, expect, it } from 'vitest';

import {
  depcruiseFindings,
  eslintFindings,
  jscpdFindings,
  knipFindings,
  stylelintFindings,
} from '../tools/gateKeys.mjs';

const keys = (list: { key: string }[]): string[] => list.map((x) => x.key);

describe('knip', () => {
  const issue = (line: number): string =>
    JSON.stringify({
      issues: [
        {
          file: 'src\\a.ts',
          exports: [{ name: 'x', line }],
          devDependencies: [],
          files: [],
        },
        { file: 'src/gone.ts', files: [{ name: 'src/gone.ts' }] },
      ],
    });

  it('names the file, the kind and the name, not the line', () => {
    expect(keys(knipFindings(issue(10)))).toEqual([
      'src/a.ts|exports|x',
      'src/gone.ts|files|src/gone.ts',
    ]);
    expect(keys(knipFindings(issue(99)))).toEqual(keys(knipFindings(issue(10))));
  });
});

describe('depcruise', () => {
  const report = (cycle: string[]): string =>
    JSON.stringify({
      summary: {
        violations: [
          {
            rule: { name: 'no-circular' },
            from: cycle[0],
            to: cycle[1],
            cycle: cycle.map((name) => ({ name })),
          },
          { rule: { name: 'page-not-server' }, from: 'src/a.ts', to: 'src/server/b.ts' },
        ],
      },
    });

  it('keys a cycle by its sorted members, so turning it round is no new cycle', () => {
    const one = keys(depcruiseFindings(report(['src/a.ts', 'src/b.ts'])));
    const turned = keys(depcruiseFindings(report(['src/b.ts', 'src/a.ts'])));
    expect(one[0]).toBe('no-circular|src/a.ts <-> src/b.ts');
    expect(turned[0]).toBe(one[0]);
  });

  it('keys another rule by its two files', () => {
    expect(keys(depcruiseFindings(report(['src/a.ts', 'src/b.ts'])))[1]).toBe(
      'page-not-server|src/a.ts -> src/server/b.ts',
    );
  });
});

describe('jscpd', () => {
  const dup = (start: number, fragment: string): string =>
    JSON.stringify({
      duplicates: [
        {
          lines: 9,
          fragment,
          firstFile: { name: '/repo/src/b.ts', start, end: start + 8 },
          secondFile: { name: '/repo/src/a.ts', start: 40, end: 48 },
        },
      ],
    });

  it('keys a copy by its two files, sorted, and its text without white space', () => {
    const one = jscpdFindings(dup(10, 'const a = 1;\n  run(a);'), '/repo');
    const moved = jscpdFindings(dup(70, 'const a = 1;\n    run( a );'), '/repo');
    expect(one[0]?.key).toMatch(/^src\/a\.ts \+ src\/b\.ts\|[0-9a-f]{12}$/);
    expect(moved[0]?.key).toBe(one[0]?.key);
    expect(one[0]?.text).toBe('src/b.ts:10-18 = src/a.ts:40-48 (9 lines)');
  });

  it('keys another text as another copy', () => {
    const one = jscpdFindings(dup(10, 'const a = 1;'), '/repo');
    const other = jscpdFindings(dup(10, 'const a = 2;'), '/repo');
    expect(other[0]?.key).not.toBe(one[0]?.key);
  });
});

describe('sonarjs', () => {
  const report = (line: number): string =>
    JSON.stringify([
      {
        filePath: '/repo/src/a.ts',
        messages: [
          { ruleId: 'sonarjs/no-nested-conditional', message: 'Extract this ternary.', line },
          { ruleId: '@typescript-eslint/no-unused-vars', message: 'unused', line },
          { ruleId: null, message: 'parse error', line },
        ],
      },
    ]);

  it('takes only the sonarjs rules, by file, rule and message', () => {
    const found = eslintFindings(report(5), '/repo', 'sonarjs/');
    expect(keys(found)).toEqual(['src/a.ts|sonarjs/no-nested-conditional|Extract this ternary.']);
    expect(keys(eslintFindings(report(50), '/repo', 'sonarjs/'))).toEqual(keys(found));
  });
});

describe('stylelint', () => {
  const report = (first: number): string =>
    JSON.stringify([
      {
        source: '/repo/css/a.css',
        warnings: [
          {
            rule: 'no-duplicate-selectors',
            text: `Duplicate selector ".x", first used at line ${String(first)} (no-duplicate-selectors)`,
            line: 80,
          },
        ],
      },
    ]);

  it('keys a finding by file, rule and text, without the line its message names', () => {
    const found = stylelintFindings(report(48), '/repo');
    expect(found[0]?.key).toBe(
      'css/a.css|no-duplicate-selectors|Duplicate selector ".x" (no-duplicate-selectors)',
    );
    expect(stylelintFindings(report(12), '/repo')[0]?.key).toBe(found[0]?.key);
    expect(found[0]?.text).toContain('css/a.css:80');
  });
});
