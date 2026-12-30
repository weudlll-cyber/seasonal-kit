#!/usr/bin/env node
/**
 * @file   scripts/stylelint-staged.mjs
 * @brief  The pre-commit stylelint: the stylelint gate, run only when a stylelint file is staged.
 *
 * Responsibility: run by lefthook.yml before a commit that stages a `.css` file. It checks out the last commit's
 *                 folders that the project's stylelint globs read (`sk-gate.json`) into a throw-away folder and runs
 *                 `tools/gate.mjs stylelint --base <folder>`, so the commit fails on the findings it adds, as the pull
 *                 request's gate does, and never on the stock a file already has (K272). Nothing is staged, written or
 *                 left behind: the folder is removed afterwards.
 * Depends on:     tools/gate.mjs, tools/gateSettings.mjs, git, tar
 * Used by:        lefthook.yml; tests/precommit-hook.test.ts
 * Source:         new in the kit (K307).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

import { readSettings } from '../tools/gateSettings.mjs';

/**
 * The folders a list of globs reads: the path up to the first part that has a wildcard.
 * @param {string[]} globs
 * @returns {string[]}
 */
export function foldersOf(globs) {
  const folders = globs.map((glob) => {
    const parts = glob.split('/');
    const end = parts.findIndex((part) => /[*?[{]/.test(part));
    return (end < 0 ? parts.slice(0, -1) : parts.slice(0, end)).join('/') || '.';
  });
  return [...new Set(folders)];
}

/**
 * The full path of a program: the first folder of PATH that holds it. A program is started by its full path, never by
 * a name that the shell would look up again (sonarjs/no-os-command-from-path).
 * @param {string} name
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {string}
 */
export function programPath(name, env = process.env) {
  const extensions = process.platform === 'win32' ? (env.PATHEXT ?? '.EXE').split(';') : [''];
  for (const folder of (env.PATH ?? '').split(delimiter)) {
    for (const extension of extensions) {
      const file = join(folder, name + extension.toLowerCase());
      if (folder && existsSync(file)) return file;
    }
  }
  throw new Error(`${name} is not on the PATH`);
}

/**
 * @param {string} name
 * @param {string[]} args
 * @returns {import('node:child_process').SpawnSyncReturns<string>}
 */
function run(name, args) {
  return spawnSync(programPath(name), args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

/** @returns {number} the exit code */
function main() {
  const staged = run('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR']).stdout;
  if (!staged.split('\n').some((file) => file.endsWith('.css'))) return 0;
  const folders = foldersOf(readSettings(process.cwd()).stylelint);
  const base = mkdtempSync(join(tmpdir(), 'sk-stylelint-base-'));
  try {
    // The archive goes through a pipe: a drive letter in a tar file name reads as a host name.
    const made = spawnSync(
      programPath('git'),
      ['archive', '--format=tar', 'HEAD', '--', ...folders],
      {
        maxBuffer: 1 << 29,
        stdio: ['ignore', 'pipe', 'inherit'],
      },
    );
    const unpacked =
      made.status === 0
        ? spawnSync(programPath('tar'), ['-xf', '-', '-C', base], {
            input: made.stdout,
            stdio: ['pipe', 'inherit', 'inherit'],
          })
        : made;
    // The base could not be made: fail, so a commit never passes on a gate that did not run.
    if (unpacked.status !== 0) return 2;
    const gate = spawnSync(process.execPath, ['tools/gate.mjs', 'stylelint', '--base', base], {
      stdio: 'inherit',
    });
    return gate.status ?? 2;
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

if (process.argv[1] === import.meta.filename) process.exitCode = main();
