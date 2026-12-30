#!/usr/bin/env node
/**
 * @file   scripts/showcase-shard.mjs
 * @brief  One shard of the showcase's Playwright run: the spec files dealt so the shards take about the same time (K311).
 *
 * Responsibility: `node scripts/showcase-shard.mjs 2/3 [playwright options]` runs the spec files of shard 2 of 3.
 *                 Playwright's own `--shard` deals the tests in order, by count: the three shards took 4.6, 10.7
 *                 and 9.3 minutes, because a test of `ownHeld.spec.ts` takes 7 s and one of `axe.spec.ts` half a
 *                 second. Here each spec file has a weight, the seconds its tests took in CI
 *                 (./showcase-weights.json; a file it does not name weighs `DEFAULT_SECONDS`), and the files are dealt
 *                 heaviest first, each to the shard that has the least so far. Every spec file is in exactly one
 *                 shard, so no test is left out. `weigh <report.json>` prints the weights of a Playwright JSON report
 *                 (`--reporter=json`), to be pasted into the file when the specs have changed much.
 * Depends on:     @playwright/test (its command line), ./showcase-weights.json
 * Used by:        .github/workflows/ci.yml (job showcase-shard); tests/showcase-shard.test.ts
 * Source:         new in the kit (K311), after the shards of K306.
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// What a spec file weighs that the weights do not name: a new file, or one of a few quick tests.
export const DEFAULT_SECONDS = 3;
// `weigh` prints only the files that matter to the deal.
const MIN_PRINTED_SECONDS = 5;

/**
 * The spec files of the showcase: the ones Playwright runs (`fitGuarantee*` only where the proof is asked for).
 * @param {string} dir
 * @param {NodeJS.ProcessEnv} env
 * @returns {string[]}
 */
export function specFiles(dir, env = process.env) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.spec.ts'))
    .filter((name) => env['SK_FIT_PROOF'] !== undefined || !name.startsWith('fitGuarantee'))
    .sort((a, b) => a.localeCompare(b));
}

/** @typedef {{ files: string[], seconds: number }} Shard */

/**
 * @param {string[]} files
 * @param {Record<string, number>} weights seconds by file name
 * @param {number} count the number of shards
 * @returns {string[][]} the files of each shard, each list in name order
 */
export function deal(files, weights, count) {
  const weight = (/** @type {string} */ file) => weights[file] ?? DEFAULT_SECONDS;
  /** @type {Shard[]} */
  const shards = Array.from({ length: count }, () => ({ files: [], seconds: 0 }));
  const heaviestFirst = [...files].sort((a, b) => weight(b) - weight(a) || a.localeCompare(b));
  for (const file of heaviestFirst) {
    const lightest = shards.reduce(
      (least, s) => (s.seconds < least.seconds ? s : least),
      /** @type {Shard} */ (shards[0]),
    );
    lightest.files.push(file);
    lightest.seconds += weight(file);
  }
  return shards.map((s) => s.files.toSorted((a, b) => a.localeCompare(b)));
}

/**
 * @param {string} text "2/3"
 * @returns {{ current: number, total: number }}
 */
export function parseShard(text) {
  const match = /^(\d+)\/(\d+)$/.exec(text);
  const current = Number(match?.[1]);
  const total = Number(match?.[2]);
  if (!match || current < 1 || current > total)
    throw new Error(`a shard is "n/total", not "${text}"`);
  return { current, total };
}

/**
 * @typedef {{ file?: string, specs?: { tests: { results: { duration: number }[] }[] }[], suites?: Suite[] }} Suite
 */

/**
 * The seconds the tests of each spec file took, in a Playwright JSON report.
 * @param {{ suites?: Suite[] }} report
 * @returns {Record<string, number>} whole seconds, only the files of MIN_PRINTED_SECONDS or more, heaviest first
 */
export function weigh(report) {
  /** @type {Record<string, number>} */
  const seconds = {};
  /**
   * @param {Suite} suite
   * @param {string} file
   */
  const walk = (suite, file) => {
    const here = suite.file ?? file;
    for (const spec of suite.specs ?? [])
      for (const test of spec.tests)
        for (const result of test.results)
          seconds[here] = (seconds[here] ?? 0) + result.duration / 1000;
    for (const child of suite.suites ?? []) walk(child, here);
  };
  for (const suite of report.suites ?? []) walk(suite, '');
  /** @type {[string, number][]} */
  const rows = Object.entries(seconds).map(([file, s]) => [
    file.split('/').pop() ?? file,
    Math.round(s),
  ]);
  return Object.fromEntries(
    rows
      .filter(([, s]) => s >= MIN_PRINTED_SECONDS)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  );
}

// A spec file as the regular expression Playwright takes for a file argument (it matches the absolute path).
export const patternOf = (/** @type {string} */ file) =>
  `[\\\\/]${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;

/**
 * @param {string} file
 * @returns {unknown}
 */
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

/** @returns {number} the exit code */
function main() {
  const [what, ...rest] = process.argv.slice(2);
  const here = import.meta.dirname;
  if (what === 'weigh') {
    process.stdout.write(
      `${JSON.stringify(weigh(/** @type {{ suites?: Suite[] }} */ (readJson(rest[0] ?? ''))), null, 2)}\n`,
    );
    return 0;
  }
  const { current, total } = parseShard(what ?? '');
  const weights = /** @type {Record<string, number>} */ (
    readJson(join(here, 'showcase-weights.json'))
  );
  const mine = deal(specFiles(join(here, '..', 'showcase')), weights, total)[current - 1] ?? [];
  if (mine.length === 0) throw new Error(`shard ${what ?? ''} has no spec file`);
  const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
  const run = spawnSync(process.execPath, [cli, 'test', ...rest, ...mine.map(patternOf)], {
    stdio: 'inherit',
  });
  return run.status ?? 2;
}

if (process.argv[1] === import.meta.filename) process.exitCode = main();
