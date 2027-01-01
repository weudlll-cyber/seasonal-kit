/**
 * @file   tools/gateSettings.mjs
 * @brief  What a project changes in the five gates: its root, its config files and the folders and globs the tools read (K300).
 *
 * Responsibility: `readSettings(root, file)` gives the settings of one run: the project's root (the tools start from its
 *                 `node_modules`), where the five config files are (`configs`: knip, jscpd, depcruise, eslint,
 *                 stylelint), the files they import that the base checkout needs too (`copy`, K330), the folders dependency-cruiser walks (`depcruise`), the folders ESLint lints for sonarjs (`sonarjs`, K377)
 *                 and the globs stylelint reads (`stylelint`). What a project does not name is the default below. They come from the small file
 *                 `sk-gate.json` in the root (or the file `--config` names), which a template in
 *                 docs/templates/sk-gate.json starts; a key that is not one of the five, or a value of the wrong
 *                 shape, is refused with the key's name, so a typo does not silently run the defaults.
 *                 `parseArgs(args)` reads the command line: `<gate>|stock`, `--base <dir>`, `--out <dir>`,
 *                 `--root <dir>` (default: where it is called from) and `--config <file>`.
 * Depends on:     node:fs, node:path
 * Used by:        ./gate.mjs; tests/gate-settings.test.ts
 * Source:         new in the kit (K300); the values are what `tools/gate.mjs` had fixed for the kit (K272).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** @typedef {'knip' | 'jscpd' | 'depcruise' | 'eslint' | 'stylelint'} ConfigKey */
/** @typedef {{ root: string, configs: Record<ConfigKey, string>, copy: string[], depcruise: string[], sonarjs: string[], stylelint: string[] }} Settings */

export const SETTINGS_FILE = 'sk-gate.json';

/** The five files that hold the gates' rules, by the tool they are for. */
export const DEFAULT_CONFIGS = {
  knip: 'knip.json',
  jscpd: '.jscpd.json',
  depcruise: '.dependency-cruiser.cjs',
  eslint: 'eslint.config.js',
  stylelint: 'stylelint.config.js',
};

// Files the five config files import, copied over the base checkout where they exist (a file that is not there is
// skipped): the template's sonarjs block as a file of its own, which a game's `eslint.config.js` imports. Without it the
// base's lint stops at the missing import ("could not run in .base-checkout", Cases, K330).
const DEFAULT_COPY = ['eslint-sonarjs.config.js'];

const DEFAULT_DEPCRUISE = ['src'];
// The whole project, as before; a project that has other code than what the gate judges (tests, end-to-end, tools) names the
// folders it judges, so ESLint does not load the type checker for the rest (K377).
const DEFAULT_SONARJS = ['.'];
const DEFAULT_STYLELINT = ['**/*.css'];

/**
 * @param {unknown} value
 * @param {string} key
 * @returns {string[]}
 */
function listOf(value, key) {
  const list = Array.isArray(value) ? /** @type {unknown[]} */ (value) : [];
  const names = list.filter(isName);
  if (names.length === 0 || names.length !== list.length) {
    throw new Error(`${SETTINGS_FILE}: "${key}" is a list of strings, at least one`);
  }
  return names;
}

/**
 * @param {unknown} value
 * @returns {value is string} a name: a string that is not empty
 */
const isName = (value) => typeof value === 'string' && value !== '';

/**
 * @param {unknown} value
 * @returns {Record<ConfigKey, string>}
 */
function configsOf(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${SETTINGS_FILE}: "configs" is an object of file names`);
  }
  const given = /** @type {Record<string, unknown>} */ (value);
  for (const key of Object.keys(given)) {
    if (!(key in DEFAULT_CONFIGS)) {
      throw new Error(
        `${SETTINGS_FILE}: "configs.${key}" is not one of ${Object.keys(DEFAULT_CONFIGS).join(', ')}`,
      );
    }
    if (!isName(given[key])) {
      throw new Error(`${SETTINGS_FILE}: "configs.${key}" is a file name`);
    }
  }
  return /** @type {Record<ConfigKey, string>} */ ({ ...DEFAULT_CONFIGS, ...given });
}

/**
 * What the settings file names: an object of the three known keys, `{}` where an optional file is not there.
 * @param {string} path
 * @param {boolean} required the file was asked for by name, so it must be there
 * @returns {Record<string, unknown>}
 */
function readGiven(path, required) {
  if (required && !existsSync(path)) throw new Error(`No settings file ${path}`);
  /** @type {unknown} */
  const parsed = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${SETTINGS_FILE} is an object`);
  }
  const given = /** @type {Record<string, unknown>} */ (parsed);
  const known = ['configs', 'copy', 'depcruise', 'sonarjs', 'stylelint'];
  for (const key of Object.keys(given)) {
    if (!known.includes(key)) {
      throw new Error(`${SETTINGS_FILE}: "${key}" is not one of ${known.join(', ')}`);
    }
  }
  return given;
}

/**
 * The settings of a project: the defaults, with what its settings file names.
 * @param {string} root the project's folder
 * @param {string} [file] the settings file; without it `sk-gate.json` in the root, if there is one
 * @returns {Settings}
 */
export function readSettings(root, file) {
  const base = resolve(root);
  const given = readGiven(
    file === undefined ? join(base, SETTINGS_FILE) : resolve(file),
    file !== undefined,
  );
  return {
    root: base,
    configs: given['configs'] === undefined ? { ...DEFAULT_CONFIGS } : configsOf(given['configs']),
    copy: given['copy'] === undefined ? DEFAULT_COPY : listOf(given['copy'], 'copy'),
    depcruise:
      given['depcruise'] === undefined
        ? DEFAULT_DEPCRUISE
        : listOf(given['depcruise'], 'depcruise'),
    sonarjs: given['sonarjs'] === undefined ? DEFAULT_SONARJS : listOf(given['sonarjs'], 'sonarjs'),
    stylelint:
      given['stylelint'] === undefined
        ? DEFAULT_STYLELINT
        : listOf(given['stylelint'], 'stylelint'),
  };
}

/**
 * The command line: what to run (a gate, or `stock`) and the options that follow it.
 * @param {string[]} args
 * @returns {{ what: string | undefined, base?: string, out?: string, root: string, config?: string }}
 */
export function parseArgs(args) {
  const [what, ...rest] = args;
  /** @type {Record<string, string>} */
  const found = {};
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i] ?? '';
    const value = rest[i + 1];
    if (
      !['--base', '--out', '--root', '--config'].includes(flag) ||
      value === undefined ||
      value.startsWith('--')
    ) {
      throw new Error(`Unknown or incomplete option "${flag}"`);
    }
    found[flag.slice(2)] = value;
    i += 1;
  }
  return {
    what,
    ...(found['base'] === undefined ? {} : { base: found['base'] }),
    ...(found['out'] === undefined ? {} : { out: found['out'] }),
    root: found['root'] ?? process.cwd(),
    ...(found['config'] === undefined ? {} : { config: found['config'] }),
  };
}
