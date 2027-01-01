/**
 * @file   tests/precommit-hook.test.ts
 * @brief  The pre-commit hook checks only what is staged, and its checks run side by side after Prettier (K307).
 *
 * Responsibility: reads lefthook.yml as text: Prettier writes first and re-stages, one group of four checks follows
 *                 in parallel, every check is given the staged files (or reads them itself) and none runs over the
 *                 whole tree; the lint is the fast one (`SK_FAST_LINT`: no rule that needs the type checker, and the
 *                 sonarjs plugin is not loaded for it, K310); the folders `scripts/stylelint-staged.mjs` takes from the
 *                 last commit; and the full path it starts `git` and `tar` by.
 * Depends on:     lefthook.yml, scripts/stylelint-staged.mjs
 * Source:         new in the kit (K307).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { foldersOf, programPath } from '../scripts/stylelint-staged.mjs';

const hook = readFileSync('lefthook.yml', 'utf8');
const group = hook.slice(hook.indexOf('- group:'));
const unitTests = hook.slice(hook.indexOf('- name: unit tests of the staged sources'));

describe('lefthook.yml', () => {
  it('formats first, re-stages what Prettier rewrote, and only then checks', () => {
    const format = hook.indexOf('name: format');
    expect(format).toBeGreaterThan(-1);
    expect(format).toBeLessThan(hook.indexOf('- group:'));
    expect(hook.slice(format, hook.indexOf('- group:'))).toContain('stage_fixed: true');
  });

  it('runs lint, stylelint and gitleaks side by side, and the related unit tests alone after them (K348)', () => {
    expect(group).toContain('parallel: true');
    for (const name of ['lint', 'stylelint', 'gitleaks'])
      expect(group, name).toContain(`- name: ${name}`);
    // The tests are a job of their own, after the group's last job: not started beside the lint.
    expect(hook.indexOf('- name: unit tests of the staged sources')).toBeGreaterThan(
      hook.indexOf('- name: gitleaks'),
    );
    // Same indent as the group's own line: a job of the list, not of the group.
    expect(hook).toMatch(/\n {4}- group:[\s\S]*\n {4}- name: unit tests of the staged sources/);
  });

  it('gives eslint and the unit tests the staged files, and no check walks the whole tree', () => {
    expect(group).toContain('eslint --max-warnings 0 --no-warn-ignored {staged_files}');
    expect(unitTests).toContain('vitest related --run');
    expect(unitTests).toContain('{staged_files}');
    expect(hook).not.toMatch(/eslint \.|vitest run|tsc |playwright/);
  });

  it("starts one test worker, not one per core (K345, K348: workers starting together hit vitest's start limit)", () => {
    expect(unitTests).toMatch(/vitest related .*--maxWorkers=1 /);
  });
});

describe('the lint of the hook', () => {
  it('is the fast one: SK_FAST_LINT is set on the lint job, and the config leaves the typed rules out then', () => {
    expect(
      group.slice(group.indexOf('- name: lint'), group.indexOf('- name: stylelint')),
    ).toContain("SK_FAST_LINT: '1'");
    const config = readFileSync('eslint.config.js', 'utf8');
    expect(config).toContain("process.env['SK_FAST_LINT'] !== '1'");
    // The gate's plugin costs about 10 s to load: it is imported where the gate asks for it, not at the top.
    expect(config).not.toMatch(/^import .* from 'eslint-plugin-sonarjs'/m);
  });

  it('finds a rule of the syntax and none that needs the type checker', () => {
    const source = 'export default 1;\nasync function f(): Promise<void> {}\nf();\n';
    const run = spawnSync(
      process.execPath,
      [
        'node_modules/eslint/bin/eslint.js',
        '--stdin',
        '--stdin-filename',
        'src/probe.ts',
        '-f',
        'json',
      ],
      { input: source, encoding: 'utf8', env: { ...process.env, SK_FAST_LINT: '1' } },
    );
    const rules = (JSON.parse(run.stdout) as { messages: { ruleId: string }[] }[]).flatMap((r) =>
      r.messages.map((m) => m.ruleId),
    );
    expect(rules).toContain('no-restricted-syntax');
    expect(rules).not.toContain('@typescript-eslint/no-floating-promises');
  }, 120_000);
});

describe('the folders stylelint-staged takes from the last commit', () => {
  it('are the paths before the first wildcard, each once', () => {
    expect(foldersOf(['css/**/*.css', 'showcase/**/*.css'])).toEqual(['css', 'showcase']);
    expect(foldersOf(['css/a/**/*.css', 'css/a/*.css'])).toEqual(['css/a']);
    expect(foldersOf(['*.css'])).toEqual(['.']);
    expect(foldersOf(['css/base.css'])).toEqual(['css']);
  });
});

describe('the full path of a program', () => {
  it('is the first PATH folder that holds it, and a program that is nowhere is an error', () => {
    const first = mkdtempSync(join(tmpdir(), 'sk-path-'));
    const second = mkdtempSync(join(tmpdir(), 'sk-path-'));
    try {
      const file = process.platform === 'win32' ? 'tool.exe' : 'tool';
      writeFileSync(join(second, file), '');
      const env = { PATH: [first, second].join(delimiter), PATHEXT: '.EXE' };
      expect(programPath('tool', env)).toBe(join(second, file));
      expect(() => programPath('absent', env)).toThrow('absent is not on the PATH');
      expect(() => programPath('tool', {})).toThrow('tool is not on the PATH');
    } finally {
      rmSync(first, { recursive: true, force: true });
      rmSync(second, { recursive: true, force: true });
    }
  });
});
