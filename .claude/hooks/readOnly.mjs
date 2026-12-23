/**
 * @file   .claude/hooks/readOnly.mjs
 * @brief  The allowlist of read-only commands that may be chained (for ./command-guard.mjs).
 *
 * Responsibility: `notReadOnly(words)` judges one command of a chain (its words, from
 *                 ./shell-scan.mjs): null where it is read-only, else the command's name for the
 *                 guard's message. `redirectOk(token)` judges one redirection: only `2>&1`-style fd
 *                 copies, `>/dev/null` forms and input from a file are allowed; a write to a file
 *                 is not. The table READ_ONLY is the one place that says what is read-only: a
 *                 command is on it by its bare name (never a path, a wrapper or an environment
 *                 assignment) with a check of its arguments that is true only for the read-only
 *                 forms: sort without -o, find without -exec/-delete/-fprint, rg without --pre, sed
 *                 only for plain print/delete/substitute scripts (no -i, no w/e commands), git only
 *                 for its listing subcommands (branch, tag, remote, config, stash in list forms
 *                 only; no -c, no --output, no --ext-diff). Interpreters (node, python, awk), pnpm,
 *                 npm, npx, gh and every git subcommand that writes are not on it. A word that
 *                 expands (`$x`, a command substitution) is refused for every command that is not
 *                 FREE, because the expansion could be an option the check never saw.
 * Depends on:     nothing
 * Source:         new (owner decision 2026-12-22: read-only commands may be chained).
 */

// Commands whose every argument is harmless: they read, print or measure and cannot write or run.
const FREE = new Set([
  ...['ls', 'cat', 'head', 'tail', 'wc', 'grep', 'egrep', 'fgrep', 'cut', 'tr', 'echo', 'printf'],
  ...['pwd', 'which', 'stat', 'basename', 'dirname', 'realpath', 'diff', 'du', 'df', 'tac', 'nl'],
  ...['whoami', 'uname'],
]);
const EXPANDS = /\$[({A-Za-z_]/;

/** @param {RegExp} bad @returns {(args: string[]) => boolean} */
const without = (bad) => (args) => !args.some((a) => bad.test(a));

const FIND_WRITES = new Set(['-exec', '-execdir', '-ok', '-okdir', '-delete']);
const DATE_OK = /^(\+.*|-u|--utc|--universal|-R|--rfc-2822|-I\w*|--iso-8601(=.*)?|--date=.*)$/;
// sed: print / delete / quit / line number commands, and substitutions without the w and e flags.
const SED_ADDR = String.raw`(?:\d+|\$|\/(?:[^/\\]|\\.)*\/)`;
const SED_SIMPLE = new RegExp(`^${SED_ADDR}?(?:,${SED_ADDR})?!?[pdq=]$`);
const SED_SUBST = new RegExp(
  `^${SED_ADDR}?(?:,${SED_ADDR})?s([/|#,:@])(?:(?!\\1)[^\\\\]|\\\\.)*\\1(?:(?!\\1)[^\\\\]|\\\\.)*\\1[gpiImM0-9]*$`,
);
const SED_FLAGS = /^(-[nEr]+|--quiet|--silent|--regexp-extended)$/;

/** @param {string[]} args */
function dateOk(args) {
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '-d' || args[i] === '-r') i += 1;
    else if (!DATE_OK.test(args[i] ?? '')) return false;
  }
  return true;
}

/** @param {string[]} args */
function sedOk(args) {
  /** @type {string[]} */
  const scripts = [];
  const rest = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i] ?? '';
    if (a === '-e') scripts.push(args[(i += 1)] ?? '');
    else if (SED_FLAGS.test(a)) continue;
    else if (a.startsWith('-') && a !== '-') return false;
    else rest.push(a);
  }
  if (!args.includes('-e')) scripts.push(rest.shift() ?? '');
  return scripts.every((s) => SED_SIMPLE.test(s) || SED_SUBST.test(s));
}

/**
 * A list-only form of `git branch` or `git tag`: the options on `plain`, the ones on `valued` with
 * their value, and a bare word only after `-l`/`--list` (it is then a pattern, not a name to create).
 * @param {RegExp} plain
 * @param {string[]} valued
 * @returns {(args: string[]) => boolean}
 */
function listForm(plain, valued) {
  return (args) => {
    let listing = false;
    let words = 0;
    for (let i = 0; i < args.length; i += 1) {
      const a = args[i] ?? '';
      if (valued.includes(a)) {
        i += 1;
        if ((args[i] ?? '-').startsWith('-')) return false;
      } else if (a === '-l' || a === '--list') listing = true;
      else if (a.startsWith('-')) {
        if (!plain.test(a)) return false;
      } else words += 1;
    }
    return words === 0 || listing;
  };
}

const CONFIG_READ = new Set(['--get', '--get-all', '--get-regexp', '--list', '-l']);
const CONFIG_OPTS = /^--(local|global|system|worktree|show-origin|show-scope|name-only|null)$|^-z$/;
const ANY = (/** @type {string[]} */ _args) => true;
const REMOTE_OK = /** @param {string[]} a */ (a) =>
  a.every((x) => x === '-v' || x === '--verbose') ||
  (a[0] === 'get-url' && a.slice(1).every((x) => !x.startsWith('-')));

// git's read-only subcommands, each with the check of what follows it.
const GIT_SUB = new Map([
  ...[
    ...['status', 'log', 'diff', 'show', 'ls-files', 'ls-tree', 'rev-parse', 'rev-list', 'blame'],
    ...['shortlog', 'describe', 'cat-file', 'name-rev', 'merge-base', 'for-each-ref', 'show-ref'],
    'diff-tree',
  ].map((n) => /** @type {[string, (a: string[]) => boolean]} */ ([n, ANY])),
  ['grep', without(/^(-O.*|--open-files-in-pager.*)$/)],
  [
    'branch',
    listForm(
      /^(-a|-r|-v|-vv|-i|--all|--remotes|--verbose|--show-current|--ignore-case|--no-color|--color(=\w+)?|--(no-)?column(=.*)?|--(no-)?abbrev(=\d+)?|--sort=.*|--format=.*)$/,
      ['--contains', '--no-contains', '--merged', '--no-merged', '--points-at'],
    ),
  ],
  [
    'tag',
    listForm(
      /^(-n\d*|-i|--ignore-case|--no-color|--color(=\w+)?|--(no-)?column(=.*)?|--sort=.*|--format=.*)$/,
      ['--contains', '--no-contains', '--merged', '--no-merged', '--points-at'],
    ),
  ],
  ['remote', REMOTE_OK],
  [
    'config',
    (/** @type {string[]} */ a) =>
      a.some((x) => CONFIG_READ.has(x)) &&
      a.every((x) => CONFIG_READ.has(x) || CONFIG_OPTS.test(x) || !x.startsWith('-')),
  ],
  ['stash', (/** @type {string[]} */ a) => a[0] === 'list' || a[0] === 'show'],
]);
// Options of any git subcommand that write a file or run a program.
const GIT_BAD = /^--(output|ext-diff)/;
const GIT_GLOBAL = new Set(['--no-pager', '--no-optional-locks', '-P']);

/** @param {string[]} args what follows `git` */
function gitOk(args) {
  let at = 0;
  while ((args[at] ?? '').startsWith('-')) {
    if (args[at] === '-C') at += 2;
    else if (GIT_GLOBAL.has(args[at] ?? '')) at += 1;
    else return false;
  }
  const rest = args.slice(at + 1);
  return (GIT_SUB.get(args[at] ?? '')?.(rest) ?? false) && !rest.some((a) => GIT_BAD.test(a));
}

/** @type {Map<string, (args: string[]) => boolean>} */
export const READ_ONLY = new Map([
  ...[...FREE].map((n) => /** @type {[string, (a: string[]) => boolean]} */ ([n, ANY])),
  ['sort', without(/^(-[a-zA-Z]*o|--output|--compress-program)/)],
  ['uniq', (a) => a.filter((x) => !x.startsWith('-')).length <= 1],
  ['find', (a) => a.every((x) => !FIND_WRITES.has(x) && !/^-(fprint|fls)/.test(x))],
  ['rg', without(/^--(pre|hostname-bin)(=|$)/)],
  ['file', without(/^(-[a-zA-Z]*C|--compile)/)],
  ['date', dateOk],
  ['sed', sedOk],
  ['git', gitOk],
]);

/**
 * One command of a chain: null where it is read-only, else its name.
 * @param {string[]} words
 * @returns {string | null}
 */
export function notReadOnly(words) {
  const [name = '', ...args] = words;
  const shown = name === 'git' ? words.slice(0, 2).join(' ') : name;
  if (name === '') return null;
  const rule = READ_ONLY.get(name);
  if (rule === undefined || (!FREE.has(name) && args.some((a) => EXPANDS.test(a)))) return shown;
  return rule(args) ? null : shown;
}

// `2>&1`, `1>&2`, `>/dev/null`, `2>/dev/null`, `&>/dev/null`, and input from a file or here-string.
const REDIRECT_OK = /^(?:\d?>>?\/dev\/null|&>>?\/dev\/null|\d?>&\d|<(?!\().*)$/;

/** @param {string} token one redirection from the scan */
export const redirectOk = (token) => REDIRECT_OK.test(token);
