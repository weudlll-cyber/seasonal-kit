#!/usr/bin/env node
/**
 * @file   scripts/sweep-branches.mjs
 * @brief  Deletes named remote branches that are done with, and refuses every other one, saying why (the release's last step).
 *
 * Responsibility: run by `.github/workflows/sweep-branches.yml` (`workflow_dispatch` only). It takes two lists of branch
 *                 names, `BRANCHES` (a branch to delete when every commit of it is in `master`) and `SPENT` (one line per
 *                 branch, `name: reason`: a picture or spent branch that may go although commits of it are not in `master`,
 *                 and only with a reason). `decide` is the pure part the test reads (tests/sweep-branches.test.ts): it never
 *                 deletes `master`, a `renovate/` head, the head of an open pull request or a branch that is not on origin,
 *                 deletes a branch whose head is an ancestor of `master`, deletes a spent branch that has a reason, and
 *                 refuses anything else. `main` prints what was deleted and what was refused, with the reason for each, and
 *                 exits 1 when a branch was named that it refused (so the run shows red and nobody reads a green run as
 *                 "all gone"). `DRY_RUN=true` decides and prints, and deletes nothing.
 * Depends on:     node, git and gh (each by its full path, ./stylelint-staged.mjs `programPath`)
 * Source:         new in the kit (owner order of 2027-01-01: the command guard keeps refusing a branch delete by hand, so the
 *                 delete is a workflow with a decision function and a test).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { programPath } from './stylelint-staged.mjs';

/**
 * @typedef {object} Facts
 * @property {string} branch       the branch's name
 * @property {boolean} onOrigin    the branch exists on origin
 * @property {boolean} inMaster    the head of the branch is an ancestor of master (every commit of it is in master)
 * @property {boolean} openPr      the branch is the head of an open pull request
 * @property {string | undefined} spent  the reason the input gives for a picture or spent branch, if it names it
 */

/**
 * The names of a list: separated by spaces, commas or lines, each once, in order.
 * @param {string} text
 * @returns {string[]}
 */
export function parseNames(text) {
  return [...new Set(text.split(/[\s,]+/).filter((name) => name !== ''))];
}

/**
 * The spent list: one `name: reason` per line. A line without a reason has the reason `''` (decide refuses it).
 * @param {string} text
 * @returns {Map<string, string>}
 */
export function parseSpent(text) {
  /** @type {Map<string, string>} */
  const spent = new Map();
  for (const line of text.split('\n')) {
    const colon = line.indexOf(':');
    const name = (colon < 0 ? line : line.slice(0, colon)).trim();
    if (name === '') continue;
    spent.set(name, colon < 0 ? '' : line.slice(colon + 1).trim());
  }
  return spent;
}

/**
 * Whether to delete a branch, and why or why not.
 * @param {Facts} facts
 * @returns {{ readonly remove: boolean, readonly why: string }}
 */
export function decide(facts) {
  const { branch } = facts;
  if (branch === 'master') return { remove: false, why: 'master is never deleted' };
  if (branch.startsWith('renovate/'))
    return { remove: false, why: 'a renovate head belongs to the bot' };
  if (!facts.onOrigin) return { remove: false, why: 'not on origin: nothing to delete' };
  if (facts.openPr) return { remove: false, why: 'the head of an open pull request' };
  if (facts.inMaster) return { remove: true, why: 'every commit of it is in master' };
  if (facts.spent === undefined)
    return { remove: false, why: 'commits of it are not in master and it is not named as spent' };
  if (facts.spent === '')
    return { remove: false, why: 'named as spent, but with no reason: a reason is required' };
  return { remove: true, why: `spent: ${facts.spent}` };
}

/**
 * @param {string} name
 * @param {string[]} args
 * @returns {import('node:child_process').SpawnSyncReturns<string>}
 */
function run(name, args) {
  return spawnSync(programPath(name), args, { encoding: 'utf8' });
}

/**
 * @param {string} name
 * @param {string[]} args
 * @returns {string}
 */
function out(name, args) {
  return execFileSync(programPath(name), args, { encoding: 'utf8' });
}

/**
 * @param {Map<string, string>} spent
 * @param {string[]} names
 * @returns {Facts[]}
 */
function gather(spent, names) {
  const onOrigin = new Set(
    out('git', ['ls-remote', '--heads', 'origin'])
      .split('\n')
      .map((line) => /refs\/heads\/(.+)$/.exec(line)?.[1])
      .filter((name) => name !== undefined),
  );
  /** @type {unknown} */
  const prs = JSON.parse(
    out('gh', ['pr', 'list', '--state', 'open', '--limit', '200', '--json', 'headRefName']),
  );
  /** @type {unknown[]} */
  const list = Array.isArray(prs) ? prs : [];
  const heads = new Set(
    list.map((pr) => String(/** @type {{headRefName?: unknown}} */ (pr).headRefName)),
  );
  return names.map((branch) => ({
    branch,
    onOrigin: onOrigin.has(branch),
    // `merge-base --is-ancestor` exits 0 when every commit of the branch is in master.
    inMaster:
      onOrigin.has(branch) &&
      run('git', ['merge-base', '--is-ancestor', `origin/${branch}`, 'origin/master']).status === 0,
    openPr: heads.has(branch),
    spent: spent.get(branch),
  }));
}

/**
 * @param {NodeJS.ProcessEnv} env BRANCHES, SPENT, DRY_RUN
 * @returns {number} the exit code
 */
function main(env) {
  const spent = parseSpent(env.SPENT ?? '');
  const names = [...new Set([...parseNames(env.BRANCHES ?? ''), ...spent.keys()])];
  if (names.length === 0) {
    process.stderr.write('sweep-branches: name at least one branch.\n');
    return 2;
  }
  const dry = env.DRY_RUN === 'true';
  let refused = 0;
  for (const facts of gather(spent, names)) {
    const { remove, why } = decide(facts);
    if (!remove) {
      refused += 1;
      process.stdout.write(`REFUSED  ${facts.branch}: ${why}\n`);
    } else if (dry) {
      process.stdout.write(`WOULD DELETE  ${facts.branch}: ${why}\n`);
    } else {
      const done = run('git', ['push', 'origin', '--delete', facts.branch]);
      if (done.status !== 0) refused += 1;
      process.stdout.write(
        done.status === 0
          ? `DELETED  ${facts.branch}: ${why}\n`
          : `FAILED   ${facts.branch}: the push was refused: ${done.stderr.trim()}\n`,
      );
    }
  }
  return refused === 0 ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  process.exitCode = main(process.env);
