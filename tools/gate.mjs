/**
 * @file   tools/gate.mjs
 * @brief  The five code-quality gates, run the same way in a pull request, by hand and in the nightly report (K272).
 *
 * Responsibility: `node tools/gate.mjs <gate> --base <dir>` runs one gate on this tree and on a checkout of the base
 *                 branch in <dir>, and fails (exit 1) listing the findings that are new (./newFindings); the gates
 *                 are knip (dead code), jscpd (copies), depcruise (import cycles and layer rules), sonarjs (complex
 *                 or nested code) and stylelint (duplicate and dead style rules). Without `--base` it counts the
 *                 whole stock of that gate and fails only where the tool cannot run (exit 2).
 *                 `node tools/gate.mjs stock [--out <dir>]` counts the stock of all five and writes `stock.md` and
 *                 `stock.json` to <dir> (default `gate-stock`): the nightly report.
 *                 The base is judged by this tree's rules: the five config files are copied over the base checkout
 *                 (`CONFIGS`) and its `node_modules` is this tree's, so a finding is new under today's rules and a
 *                 rule that was added in the change itself does not flag the whole stock. Run it on a throw-away
 *                 checkout, never on a tree whose files matter. Where GitHub's `GITHUB_STEP_SUMMARY` is set the
 *                 report goes there too.
 * Depends on:     ./newFindings, ./gateKeys; knip, jscpd, dependency-cruiser, eslint, stylelint (started by Node
 *                 from this tree's node_modules, not through pnpm)
 * Used by:        .github/workflows/ci.yml (the five jobs), .github/workflows/quality-stock.yml; tests/gate.test.ts
 * Source:         new in the kit (K272).
 */
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import {
  depcruiseFindings,
  eslintFindings,
  jscpdFindings,
  knipFindings,
  stylelintFindings,
} from './gateKeys.mjs';
import { newFindings } from './newFindings.mjs';

/** @typedef {import('./newFindings.mjs').Finding} Finding */
/** @typedef {{ run: (dir: string) => string, keys: (raw: string, dir: string) => Finding[] }} Gate */

const ROOT = resolve(import.meta.dirname, '..');

/**
 * A JSON file read as the shape its caller names (a tool's package.json, a config).
 * @template T
 * @param {string} file
 * @returns {T}
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-return -- the shape is the caller's typedef
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

// The files that hold the gates' rules: they are copied over the base checkout.
export const CONFIGS = [
  'knip.json',
  '.jscpd.json',
  '.dependency-cruiser.cjs',
  'eslint.config.js',
  'stylelint.config.js',
];

/**
 * The file a package's command runs, from its `bin` in this tree's node_modules. The tools are started by Node
 * itself, not through pnpm, a shell or a `.bin` shim: pnpm in the base checkout would look at its own (linked)
 * `node_modules` and may install into it.
 * @param {string} pkg
 * @param {string} [command] the bin name where it is not the package's
 * @returns {string}
 */
function binOf(pkg, command = pkg) {
  const folder = join(ROOT, 'node_modules', pkg);
  /** @type {{ bin: string | Record<string, string> }} */
  const { bin } = readJson(join(folder, 'package.json'));
  return join(folder, typeof bin === 'string' ? bin : (bin[command] ?? ''));
}

/**
 * One tool, in `dir`. The tools exit non-zero for findings, so the exit code is not read: a tool that could not run
 * gives no report, and that is what fails.
 * @param {string} dir
 * @param {[string, string]} command the package and its bin name
 * @param {string[]} args
 * @param {Record<string, string>} [extraEnv]
 * @returns {string} what the tool wrote to stdout
 */
function tool(dir, [pkg, name], args, extraEnv = {}) {
  const done = spawnSync(process.execPath, [binOf(pkg, name), ...args], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 1 << 29,
    env: { ...process.env, ...extraEnv },
  });
  if (done.error !== undefined) throw done.error;
  return done.stdout;
}

// stylelint writes its JSON to a file, not to stdout (it prints to stderr).
function stylelintRaw(/** @type {string} */ dir) {
  const out = join(tmpdir(), `stylelint-${String(process.pid)}.json`);
  const args = ['css/**/*.css', 'showcase/**/*.css', '-f', 'json', '--output-file', out];
  tool(dir, ['stylelint', 'stylelint'], args);
  return readFileSync(out, 'utf8');
}

// jscpd writes its JSON report to the folder its config names.
function jscpdRaw(/** @type {string} */ dir) {
  tool(dir, ['jscpd', 'jscpd'], ['--config', '.jscpd.json']);
  return readFileSync(join(dir, '.jscpd-report', 'jscpd-report.json'), 'utf8');
}

/** @type {Record<string, Gate>} */
export const GATES = {
  knip: {
    run: (dir) =>
      tool(dir, ['knip', 'knip'], ['--no-progress', '--no-exit-code', '--reporter', 'json']),
    keys: (raw) => knipFindings(raw),
  },
  jscpd: { run: jscpdRaw, keys: (raw, dir) => jscpdFindings(raw, dir) },
  depcruise: {
    run: (dir) =>
      tool(
        dir,
        ['dependency-cruiser', 'depcruise'],
        ['--config', '.dependency-cruiser.cjs', '--output-type', 'json', 'src'],
      ),
    keys: (raw) => depcruiseFindings(raw),
  },
  sonarjs: {
    run: (dir) => tool(dir, ['eslint', 'eslint'], ['.', '-f', 'json'], { SK_SONARJS: '1' }),
    keys: (raw, dir) => eslintFindings(raw, dir, 'sonarjs/'),
  },
  stylelint: { run: stylelintRaw, keys: (raw, dir) => stylelintFindings(raw, dir) },
};

/**
 * The findings of one gate on one tree. A report that is not JSON means the tool could not run.
 * @param {string} name
 * @param {string} dir
 * @returns {Finding[]}
 */
export function runGate(name, dir) {
  const gate = GATES[name];
  if (gate === undefined)
    throw new Error(`No gate named "${name}" (${Object.keys(GATES).join(', ')})`);
  const raw = gate.run(dir);
  try {
    return gate.keys(raw, dir);
  } catch (error) {
    throw new Error(`${name} could not run in ${dir}: ${raw.slice(0, 400)}`, { cause: error });
  }
}

// The base checkout judged by this tree's rules and tools.
function prepareBase(/** @type {string} */ base) {
  const modules = join(base, 'node_modules');
  if (!existsSync(modules)) symlinkSync(join(ROOT, 'node_modules'), modules, 'junction');
  for (const file of CONFIGS) copyFileSync(join(ROOT, file), join(base, file));
  // jscpd stops at a folder its config names that the base does not have yet (a new `tools/`).
  /** @type {{ path: string[] }} */
  const { path } = readJson(join(ROOT, '.jscpd.json'));
  for (const folder of path) mkdirSync(join(base, folder), { recursive: true });
}

// Prints a report, and adds it to GitHub's step summary where there is one.
function say(/** @type {string[]} */ lines) {
  const text = `${lines.join('\n')}\n`;
  process.stdout.write(text);
  const summary = process.env['GITHUB_STEP_SUMMARY'];
  if (summary !== undefined) appendFileSync(summary, `\`\`\`\n${text}\`\`\`\n`);
}

// One gate against the base: exit 1 for any new finding.
function againstBase(/** @type {string} */ name, /** @type {string} */ base) {
  prepareBase(base);
  const head = runGate(name, ROOT);
  const old = runGate(name, base);
  const fresh = newFindings(old, head);
  say([
    `${name}: ${String(head.length)} findings on this tree, ${String(old.length)} on the base, ${String(fresh.length)} new`,
    ...fresh.map((f) => `  new: ${f.text}`),
  ]);
  return fresh.length === 0 ? 0 : 1;
}

// The whole stock of the gates named, to the report files.
function stock(/** @type {string[]} */ names, /** @type {string} */ out) {
  mkdirSync(out, { recursive: true });
  /** @type {Record<string, string[]>} */
  const all = {};
  for (const name of names) all[name] = runGate(name, ROOT).map((f) => f.text);
  const lines = names.map((name) => `${name}: ${String(all[name]?.length ?? 0)} findings`);
  const md = ['# Code-quality stock', '', ...lines.map((l) => `- ${l}`)];
  for (const name of names)
    md.push('', `## ${name}`, '', ...(all[name] ?? []).map((t) => `- ${t}`));
  writeFileSync(join(out, 'stock.json'), `${JSON.stringify(all, null, 2)}\n`);
  writeFileSync(join(out, 'stock.md'), `${md.join('\n')}\n`);
  say(lines);
  return 0;
}

/**
 * @param {string[]} args
 * @returns {number} the exit code
 */
export function main(args) {
  const [what, ...rest] = args;
  const option = (/** @type {string} */ flag) => rest[rest.indexOf(flag) + 1];
  if (what === undefined) return usage();
  if (what === 'stock') return stock(Object.keys(GATES), option('--out') ?? 'gate-stock');
  const base = rest.includes('--base') ? option('--base') : undefined;
  if (base !== undefined) return againstBase(what, base);
  return stock([what], option('--out') ?? 'gate-stock');
}

function usage() {
  process.stderr.write(
    `usage: node tools/gate.mjs <${Object.keys(GATES).join('|')}> --base <dir>\n       node tools/gate.mjs stock [--out <dir>]\n`,
  );
  return 2;
}

if (process.argv[1] === import.meta.filename) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}
