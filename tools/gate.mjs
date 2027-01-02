#!/usr/bin/env node
/* eslint-disable max-lines -- one flow from the tool call to the report (the tools, the base checkout, the side-by-side run, the stock): the helpers share the settings and the tool runner, and a second file would only import them back */
/**
 * @file   tools/gate.mjs
 * @brief  The five code-quality gates, run the same way in a pull request, by hand and in the nightly report; the
 *         package's `sk-gate` command (K272, K300).
 *
 * Responsibility: `sk-gate <gate> --base <dir>` runs one gate on the project's tree and on a checkout of the base
 *                 branch in <dir>, and fails (exit 1) listing the findings that are new (./newFindings); the gates
 *                 are knip (dead code), jscpd (copies), depcruise (import cycles and layer rules), sonarjs (complex
 *                 or nested code) and stylelint (duplicate and dead style rules). Without `--base` it counts the
 *                 whole stock of that gate and fails only where the tool cannot run (exit 2).
 *                 `sk-gate stock [--out <dir>]` counts the stock of all five and writes `stock.md` and
 *                 `stock.json` to <dir> (default `gate-stock`): the nightly report.
 *                 The project is the folder it is called from (`--root <dir>` names another): the tools are started from
 *                 its `node_modules`, and what a project changes (its five config files, the folders depcruise walks,
 *                 the globs stylelint reads) is `sk-gate.json` or `--config <file>` (./gateSettings). The kit itself
 *                 is a project of its own `sk-gate.json`, and its CI runs this same file.
 *                 The base is judged by the project's rules: the five config files are copied over the base checkout
 *                 and its `node_modules` is the project's, so a finding is new under today's rules and a rule that
 *                 was added in the change itself does not flag the whole stock. Run it on a throw-away checkout,
 *                 never on a tree whose files matter. Where GitHub's `GITHUB_STEP_SUMMARY` is set the report goes there
 *                 too.
 * Depends on:     ./newFindings, ./gateKeys, ./gateSettings; knip, jscpd, dependency-cruiser, eslint, stylelint
 *                 (the project's devDependencies, started by Node from its node_modules, not through pnpm)
 * Used by:        .github/workflows/ci.yml (the five jobs), .github/workflows/quality-stock.yml; tests/gate.test.ts
 * Source:         new in the kit (K272); the settings and the shipped command, K300; started through the bin and the
 *                 head and base run side by side, K329 and K330.
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import {
  depcruiseFindings,
  eslintFindings,
  jscpdFindings,
  knipFindings,
  stylelintFindings,
} from './gateKeys.mjs';
import { DEFAULT_CONFIGS, parseArgs, readSettings } from './gateSettings.mjs';
import { newFindings } from './newFindings.mjs';

/** @typedef {import('./newFindings.mjs').Finding} Finding */
/** @typedef {import('./gateSettings.mjs').Settings} Settings */
/** @typedef {{ run: (dir: string, settings: Settings) => Promise<{ raw: string, detail: string }>, keys: (raw: string, dir: string) => Finding[] }} Gate */

// The end of a tool's stderr that is kept to say why it could not run (characters).
const STDERR_KEPT = 1500;

/**
 * A JSON file read as the shape its caller names (a tool's package.json, a config).
 * @template T
 * @param {string} file
 * @returns {T}
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-return -- the shape is the caller's typedef
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

// The files that hold the gates' rules in a project that names none of its own: they are copied over the base checkout.
export const CONFIGS = Object.values(DEFAULT_CONFIGS);

/**
 * The file a package's command runs, from its `bin` in the project's node_modules. The tools are started by Node
 * itself, not through pnpm, a shell or a `.bin` shim: pnpm in the base checkout would look at its own (linked)
 * `node_modules` and may install into it.
 * @param {string} root the project
 * @param {string} pkg
 * @param {string} [command] the bin name where it is not the package's
 * @returns {string}
 */
function binOf(root, pkg, command = pkg) {
  const folder = join(root, 'node_modules', pkg);
  /** @type {{ bin: string | Record<string, string> }} */
  const { bin } = readJson(join(folder, 'package.json'));
  return join(folder, typeof bin === 'string' ? bin : (bin[command] ?? ''));
}

/**
 * One tool, in `dir`. The tools exit non-zero for findings, so the exit code is not read: a tool that could not run
 * gives no report, and that is what fails. Started and waited for, not run to the end in the way: a pull request's gate
 * judges the head and the base, two runs of one tool that do not depend on each other, and the slow ones (a type-aware
 * lint of the whole project, 12 minutes in Mini Games) are run side by side (K330).
 * @param {{ dir: string, root: string }} where the tree it runs in, and the project whose node_modules holds the tool
 * @param {[string, string]} command the package and its bin name
 * @param {string[]} args
 * @param {Record<string, string>} [extraEnv]
 * @returns {Promise<{ out: string, detail: string }>} what the tool wrote to stdout, and how it ended (its exit code or
 *          the signal that stopped it, and the end of what it wrote to stderr): what a report that is not there is
 *          explained by (K346; "could not run in .base-checkout: " with nothing after it named no cause)
 */
function tool({ dir, root }, [pkg, name], args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [binOf(root, pkg, name), ...args], {
      cwd: dir,
      env: { ...process.env, ...extraEnv },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    /** @type {Buffer[]} */
    const out = [];
    let err = '';
    child.stdout.on('data', (/** @type {Buffer} */ chunk) => out.push(chunk));
    // Only the end of stderr is kept: a tool that writes a lot of warnings must not fill the memory it may be short of.
    child.stderr.on('data', (/** @type {Buffer} */ chunk) => {
      err = `${err}${chunk.toString('utf8')}`.slice(-STDERR_KEPT);
    });
    child.on('error', reject);
    child.on('close', (code, signal) => {
      const ended = signal === null ? `exit code ${String(code)}` : `stopped by ${signal}`;
      const said = err.trim();
      resolve({
        out: Buffer.concat(out).toString('utf8'),
        detail: said === '' ? ended : `${ended}, stderr: ${said}`,
      });
    });
  });
}

// The folders of the list that are in `dir` (all of them where no tree is given); none there: the whole tree, as by default.
function foldersIn(/** @type {string[]} */ folders, /** @type {string | undefined} */ dir) {
  if (dir === undefined) return folders;
  const there = folders.filter((folder) => existsSync(join(dir, folder)));
  return there.length === 0 ? ['.'] : there;
}

/**
 * What each tool is called with: its command, its arguments by the project's settings, its environment. One place, so a
 * setting changes one argument and a test can read them.
 * @param {string} name
 * @param {Settings} s
 * @param {string} [dir] the tree it runs in: the sonarjs folders that are not in it are left out (a folder a change adds or
 *        removes is not in both trees; ESLint refuses a folder that is not there)
 * @returns {{ command: [string, string], args: string[], env?: Record<string, string> }}
 */
export function invocation(name, s, dir) {
  const c = s.configs;
  switch (name) {
    case 'knip':
      return {
        command: ['knip', 'knip'],
        args: ['--config', c.knip, '--no-progress', '--no-exit-code', '--reporter', 'json'],
      };
    case 'jscpd':
      return { command: ['jscpd', 'jscpd'], args: ['--config', c.jscpd] };
    case 'depcruise':
      return {
        command: ['dependency-cruiser', 'depcruise'],
        args: ['--config', c.depcruise, '--output-type', 'json', ...s.depcruise],
      };
    case 'sonarjs':
      return {
        command: ['eslint', 'eslint'],
        args: ['--config', c.eslint, ...foldersIn(s.sonarjs, dir), '-f', 'json'],
        env: { SK_SONARJS: '1' },
      };
    case 'stylelint':
      return {
        command: ['stylelint', 'stylelint'],
        args: ['--config', c.stylelint, ...s.stylelint, '-f', 'json'],
      };
    default:
      throw new Error(`No gate named "${name}" (${Object.keys(GATES).join(', ')})`);
  }
}

// stylelint writes its JSON to a file, not to stdout (it prints to stderr).
// (A file of its own for each run: the head and the base run side by side.)
async function stylelintRaw(/** @type {string} */ dir, /** @type {Settings} */ s) {
  const out = join(tmpdir(), `stylelint-${randomUUID()}.json`);
  const { command, args } = invocation('stylelint', s);
  const { detail } = await tool({ dir, root: s.root }, command, [...args, '--output-file', out]);
  try {
    return { raw: readIfThere(out), detail };
  } finally {
    rmSync(out, { force: true });
  }
}

// A report file as text, or nothing where the tool wrote none (it could not run: the gate says why).
const readIfThere = (/** @type {string} */ file) =>
  existsSync(file) ? readFileSync(file, 'utf8') : '';

// jscpd writes its JSON report to the folder its config names.
async function jscpdRaw(/** @type {string} */ dir, /** @type {Settings} */ s) {
  const { command, args } = invocation('jscpd', s);
  const { detail } = await tool({ dir, root: s.root }, command, args);
  /** @type {{ output?: string }} */
  const config = readJson(join(dir, s.configs.jscpd));
  const report = join(dir, config.output ?? '.jscpd-report', 'jscpd-report.json');
  return { raw: readIfThere(report), detail };
}

/** The tool's stdout as the gate's report. */
const plain =
  (/** @type {string} */ name) => async (/** @type {string} */ dir, /** @type {Settings} */ s) => {
    const { command, args, env } = invocation(name, s, dir);
    const { out, detail } = await tool({ dir, root: s.root }, command, args, env);
    return { raw: out, detail };
  };

/** @type {Record<string, Gate>} */
export const GATES = {
  knip: { run: plain('knip'), keys: (raw) => knipFindings(raw) },
  jscpd: { run: jscpdRaw, keys: (raw, dir) => jscpdFindings(raw, dir) },
  depcruise: { run: plain('depcruise'), keys: (raw) => depcruiseFindings(raw) },
  sonarjs: { run: plain('sonarjs'), keys: (raw, dir) => eslintFindings(raw, dir, 'sonarjs/') },
  stylelint: { run: stylelintRaw, keys: (raw, dir) => stylelintFindings(raw, dir) },
};

/**
 * The findings of one gate on one tree. A report that is not JSON means the tool could not run.
 * @param {string} name
 * @param {string} dir
 * @param {Settings} [settings] the project's; where it is called from, if none is given
 * @returns {Promise<Finding[]>}
 */
export async function runGate(name, dir, settings) {
  const gate = GATES[name];
  if (gate === undefined)
    throw new Error(`No gate named "${name}" (${Object.keys(GATES).join(', ')})`);
  const { raw, detail } = await gate.run(dir, settings ?? readSettings(process.cwd()));
  try {
    return gate.keys(raw, dir);
  } catch (error) {
    // What the tool wrote, else how it ended (K346): a tool that ran out of memory writes nothing to stdout.
    const said = raw.trim() === '' ? detail : `${raw.slice(0, 400)} (${detail})`;
    throw new Error(`${name} could not run in ${dir}: ${said}`, { cause: error });
  }
}

// One file of the project's, in the same place in the base (its folder made if the base has none).
function copyOver(
  /** @type {string} */ root,
  /** @type {string} */ base,
  /** @type {string} */ file,
) {
  mkdirSync(dirname(join(base, file)), { recursive: true });
  copyFileSync(join(root, file), join(base, file));
}

// The base checkout judged by the project's rules and tools.
function prepareBase(/** @type {string} */ base, /** @type {Settings} */ s) {
  const modules = join(base, 'node_modules');
  if (!existsSync(modules)) symlinkSync(join(s.root, 'node_modules'), modules, 'junction');
  for (const file of Object.values(s.configs)) copyOver(s.root, base, file);
  // What those files import (`copy`), where the project has it.
  for (const file of s.copy) if (existsSync(join(s.root, file))) copyOver(s.root, base, file);
  // jscpd stops at a folder its config names that the base does not have yet (a new `tools/`).
  /** @type {{ path: string[] }} */
  const { path } = readJson(join(s.root, s.configs.jscpd));
  for (const folder of path) mkdirSync(join(base, folder), { recursive: true });
}

// Prints a report, and adds it to GitHub's step summary where there is one.
function say(/** @type {string[]} */ lines) {
  const text = `${lines.join('\n')}\n`;
  process.stdout.write(text);
  const summary = process.env['GITHUB_STEP_SUMMARY'];
  if (summary !== undefined) appendFileSync(summary, `\`\`\`\n${text}\`\`\`\n`);
}

// One gate against the base: exit 1 for any new finding. The head and the base are run side by side.
async function againstBase(
  /** @type {string} */ name,
  /** @type {string} */ base,
  /** @type {Settings} */ s,
) {
  prepareBase(base, s);
  const [head, old] = await Promise.all([runGate(name, s.root, s), runGate(name, base, s)]);
  const fresh = newFindings(old, head);
  say([
    `${name}: ${String(head.length)} findings on this tree, ${String(old.length)} on the base, ${String(fresh.length)} new`,
    ...fresh.map((f) => `  new: ${f.text}`),
  ]);
  return fresh.length === 0 ? 0 : 1;
}

// The whole stock of the gates named, to the report files.
async function stock(
  /** @type {string[]} */ names,
  /** @type {string} */ out,
  /** @type {Settings} */ s,
) {
  mkdirSync(out, { recursive: true });
  /** @type {Record<string, string[]>} */
  const all = {};
  for (const name of names) all[name] = (await runGate(name, s.root, s)).map((f) => f.text);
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
 * @returns {Promise<number>} the exit code
 */
export async function main(args) {
  const { what, base, out, root, config } = parseArgs(args);
  if (what === undefined) return usage();
  const settings = readSettings(root, config);
  if (what === 'stock') return stock(Object.keys(GATES), out ?? 'gate-stock', settings);
  if (base !== undefined) return againstBase(what, base, settings);
  return stock([what], out ?? 'gate-stock', settings);
}

function usage() {
  process.stderr.write(
    `usage: sk-gate <${Object.keys(GATES).join('|')}> --base <dir>\n       sk-gate stock [--out <dir>]\n       both: [--root <dir>] [--config <file>]\n`,
  );
  return 2;
}

/**
 * Whether this file is the program that was started (and not imported). Called as the package's command (`pnpm exec
 * sk-gate`, a shim or a link in `node_modules/.bin`, a package folder that is itself a link, a different letter case on
 * Windows) `process.argv[1]` is the path it was reached by and `import.meta.filename` the real one, so the two are
 * compared as real paths: compared as they stand, `main()` never ran and the gate exited 0 without a word (K329).
 * @param {string | undefined} started `process.argv[1]`
 * @param {string} here this file
 * @returns {boolean}
 */
export function isStarted(started, here) {
  if (started === undefined) return false;
  try {
    return realpathSync.native(started) === realpathSync.native(here);
  } catch {
    return false;
  }
}

if (isStarted(process.argv[1], import.meta.filename)) {
  try {
    process.exitCode = await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  }
}
