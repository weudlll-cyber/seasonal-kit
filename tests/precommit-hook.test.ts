/**
 * @file   tests/precommit-hook.test.ts
 * @brief  The pre-commit hook checks only what is staged, and its checks run side by side after Prettier (K307).
 *
 * Responsibility: reads lefthook.yml as text: Prettier writes first and re-stages, one group of four checks follows
 *                 in parallel, every check is given the staged files (or reads them itself) and none runs over the
 *                 whole tree; and the folders `scripts/stylelint-staged.mjs` takes from the last commit.
 * Depends on:     lefthook.yml, scripts/stylelint-staged.mjs
 * Source:         new in the kit (K307).
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { foldersOf, programPath } from '../scripts/stylelint-staged.mjs';

const hook = readFileSync('lefthook.yml', 'utf8');
const group = hook.slice(hook.indexOf('- group:'));

describe('lefthook.yml', () => {
  it('formats first, re-stages what Prettier rewrote, and only then checks', () => {
    const format = hook.indexOf('name: format');
    expect(format).toBeGreaterThan(-1);
    expect(format).toBeLessThan(hook.indexOf('- group:'));
    expect(hook.slice(format, hook.indexOf('- group:'))).toContain('stage_fixed: true');
  });

  it('runs lint, stylelint, the related unit tests and gitleaks side by side', () => {
    expect(group).toContain('parallel: true');
    for (const name of ['lint', 'stylelint', 'unit tests of the staged sources', 'gitleaks'])
      expect(group, name).toContain(`- name: ${name}`);
  });

  it('gives eslint and the unit tests the staged files, and no check walks the whole tree', () => {
    expect(group).toContain('eslint --max-warnings 0 --no-warn-ignored {staged_files}');
    expect(group).toContain('vitest related --run');
    expect(group).toContain('{staged_files}');
    expect(hook).not.toMatch(/eslint \.|vitest run|tsc |playwright/);
  });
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
