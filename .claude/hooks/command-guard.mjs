#!/usr/bin/env node
/**
 * @file   .claude/hooks/command-guard.mjs
 * @brief  A PreToolUse hook that enforces the command rules in every Claude Code session of this
 *         repository: one command per call, no worktrees, no force-push or history rewrite.
 *
 * Responsibility: reads the hook's JSON from stdin and answers with the exit code: 0 lets the call
 *                 through, 2 blocks it with one line on stderr that tells the agent what to do
 *                 instead. It blocks, for the Bash and PowerShell tools, a command that has outside
 *                 single and double quotes any of `&&`, `||`, `;`, a pipe `|` or a second line (a
 *                 heredoc is one command only when it is the only command; ./shell-scan.mjs reads
 *                 the command); `git worktree` (any subcommand); `git push` with `--force`, `-f`
 *                 (also inside a cluster such as `-fu`), `--force-with-lease` or a `+refspec`; and
 *                 `git filter-branch`, `git filter-repo` and `git replace`. A shell started to run a
 *                 string (`bash -c`, `sh -c`, `pwsh -Command`, `cmd /c`) has that string judged by
 *                 the same rules. For the Agent and Task tools it blocks `isolation: "worktree"`. A
 *                 command that cannot be read reliably (an unbalanced quote, a heredoc that does
 *                 not end) is blocked, and so is hook input that is not JSON: it fails closed.
 *                 Since v0.53.0 the text of a command substitution, `$(...)` or a pair of backticks,
 *                 is judged as a command line of its own, the same rules (a chain, a worktree, a
 *                 force-push inside it is blocked); and the EnterWorktree tool is blocked.
 *                 Everything else passes. No dependencies; Node only, the same on Windows and
 *                 Linux. `check` is exported for tests/command-guard.test.ts.
 * Depends on:     ./shell-scan.mjs, node:fs, node:url
 * Source:         new (owner decision 2026-12-03: the rules are enforced by a hook, not only by
 *                 instructions).
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import { scan } from './shell-scan.mjs';

export { scan };

const ONE_COMMAND =
  'Run one command per tool call: no &&, ||, ; or pipe and no second line outside quotes (a heredoc only as the sole command).';
const UNREADABLE =
  'Cannot read this command reliably (an unbalanced quote or a heredoc that does not end): send one plain command.';
const NO_WORKTREE = 'No git worktree: work on a branch in this checkout.';
const NO_FORCE =
  'No force-push (--force, -f, --force-with-lease, +refspec): push the branch normally and never rewrite published history.';
const NO_REWRITE =
  'No history rewrite (git filter-branch, filter-repo, replace): add a new commit instead.';
const NO_ENTER_WORKTREE =
  'No EnterWorktree: work on a branch in this checkout (the same rule as git worktree).';
const NO_ISOLATION =
  'No isolation "worktree" for agents: run the agent without isolation, or do the work yourself.';

// Words that only run what follows them.
const WRAPPERS = new Set([
  'sudo',
  'env',
  'command',
  'exec',
  'nohup',
  'time',
  'nice',
  'builtin',
  '&',
]);
// The option that hands a shell its command string, by shell.
const SHELLS = new Map([
  ['bash', ['-c', '-lc']],
  ['sh', ['-c', '-lc']],
  ['zsh', ['-c', '-lc']],
  ['dash', ['-c']],
  ['pwsh', ['-command', '-c']],
  ['powershell', ['-command', '-c']],
  ['cmd', ['/c', '/k']],
]);
// git's options that take the next word as their value.
const GIT_VALUED = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);

/** @param {string} word */
const nameOf = (word) =>
  (word.split(/[\\/]/).pop() ?? '').toLowerCase().replace(/\.(exe|cmd|bat)$/, '');

/**
 * @param {string[]} args what follows `git push`
 * @returns {boolean}
 */
function forcesPush(args) {
  return args.some(
    (a) => a.startsWith('--force') || /^-[a-zA-Z]*f[a-zA-Z]*$/.test(a) || a.startsWith('+'),
  );
}

/**
 * @param {string[]} args what follows `git`
 * @returns {string | null}
 */
function gitReason(args) {
  let at = 0;
  while (at < args.length && (args[at] ?? '').startsWith('-')) {
    at += GIT_VALUED.has(args[at] ?? '') ? 2 : 1;
  }
  const sub = args[at] ?? '';
  const rest = args.slice(at + 1);
  if (sub === 'worktree') return NO_WORKTREE;
  if (['filter-branch', 'filter-repo', 'replace'].includes(sub)) return NO_REWRITE;
  return sub === 'push' && forcesPush(rest) ? NO_FORCE : null;
}

// Where the command itself starts: past environment assignments and the words that only run it.
/** @param {string[]} words */
function commandAt(words) {
  let at = 0;
  const skipped = (/** @type {string} */ w) =>
    WRAPPERS.has(nameOf(w)) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(w);
  while (at < words.length && skipped(words[at] ?? '')) at += 1;
  return at;
}

/**
 * A shell started to run a string: that string's reason, or null.
 * @param {string[]} words
 * @param {number} at where the shell's name is
 * @param {number} depth how many shell strings deep this command is
 * @returns {string | null}
 */
function shellReason(words, at, depth) {
  const head = nameOf(words[at] ?? '');
  const options = SHELLS.get(head);
  if (options === undefined || depth >= 3) return null;
  const flag = words.findIndex((w, i) => i > at && options.includes(w.toLowerCase()));
  const inner = flag === -1 ? undefined : words[flag + 1];
  const powershell = head === 'pwsh' || head === 'powershell';
  return inner === undefined ? null : commandReason(inner, powershell, depth + 1);
}

/**
 * The reason a command (one command: its words) is blocked, or null.
 * @param {string[]} words
 * @param {number} depth
 * @returns {string | null}
 */
function wordsReason(words, depth) {
  const at = commandAt(words);
  if (nameOf(words[at] ?? '') === 'git') return gitReason(words.slice(at + 1));
  return shellReason(words, at, depth);
}

/**
 * @param {string} command
 * @param {boolean} powershell
 * @param {number} depth
 * @returns {string | null}
 */
function commandReason(command, powershell, depth) {
  const scanned = scan(command, powershell);
  if (scanned.problem !== null) return UNREADABLE;
  if (scanned.separators.length > 0) return ONE_COMMAND;
  // What a `$(...)` or a pair of backticks runs is a command line too (since v0.53.0).
  for (const inner of depth >= 3 ? [] : scanned.substitutions) {
    const reason = commandReason(inner, powershell, depth + 1);
    if (reason !== null) return reason;
  }
  return wordsReason(scanned.words, depth);
}

/**
 * The reason a tool call is blocked, or null where it passes.
 * @param {{ tool_name?: unknown, tool_input?: { command?: unknown, isolation?: unknown } | null }} input
 * @returns {string | null}
 */
export function check(input) {
  const tool = input.tool_name;
  const given = input.tool_input ?? {};
  if (tool === 'EnterWorktree') return NO_ENTER_WORKTREE;
  if (tool === 'Agent' || tool === 'Task') {
    return given.isolation === 'worktree' ? NO_ISOLATION : null;
  }
  if (tool !== 'Bash' && tool !== 'PowerShell') return null;
  const command = typeof given.command === 'string' ? given.command : '';
  return commandReason(command, tool === 'PowerShell', 0);
}

// Run as a hook: the JSON on stdin; exit 2 and a line on stderr to block.
function main() {
  /** @type {string | null} */
  let reason;
  try {
    /** @type {unknown} */
    const input = JSON.parse(readFileSync(0, 'utf8'));
    reason = check(/** @type {Parameters<typeof check>[0]} */ (input));
  } catch {
    reason = 'The hook input is not JSON the guard can read: it blocks what it cannot judge.';
  }
  if (reason === null) return 0;
  process.stderr.write(`command-guard: ${reason}\n`);
  return 2;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
