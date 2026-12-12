# CLAUDE.md — Working rules for the kit

Every Seasonal game depends on this repository. It is held to a stricter standard than any
single game: security, hygiene, docs and tests (docs/DECISIONS.md, 2026-11-20).

## Language

Everything in this repository is English: code, comments, commit messages, docs.

## Source of truth

- Owner decisions live only in `docs/DECISIONS.md`, as dated facts. Do not reverse one without a
  task that says so; a new decision is added there in the same commit as the work it governs.
- The season colours come from the website (`seasonal-entertainment`
  `client/src/styles/tokens.css`, master). They are never edited here by hand; CI compares them.
- The source repositories (`seasonal-mini-games`, `seasonal-bingo-royale`,
  `seasonal-entertainment`, `seasonal-spirits` (Seasonal Party) and `seasonal-cases`) are
  read-only from here: read committed state with `git fetch` and `git show origin/<branch>:<path>`,
  never check out or write there. Something there that looks wrong is reported, not changed.
- Five working principles apply on every topic (docs/HANDBOOK.md "Working principles", K169): one
  solution for everyone, the goal in numbers first, compute and look, cause before fix, done
  means frozen. Read them with the handbook before a task; a need only this repository's game
  has is reported as a "Kit finding", not built around.
- Planning for the kit happens in the Seasonal Entertainment planning chat (DECISIONS K25); the
  decisions it makes are recorded here in docs/DECISIONS.md.

## What goes into the kit

- Only what a game uses: no exported item that no game uses, no file copied "for later".
- Shared CSS classes and keyframes are `sk-` prefixed, and so is every data attribute the kit
  sets or reads, as `data-sk-…` (tests/prefix.test.ts checks both; only `data-testid`, the
  testing library's, and `data-theme`, the website's, are left as they are, K31). Custom
  properties are not checked yet (BACKLOG 11). Game-specific parts
  (arena tokens, a game's own animations) stay in the game.
- No runtime dependencies. A new devDependency is pinned exactly and named, with its reason, in
  the PR.
- No install or build script runs on a game's install: `dist/` is compiled and committed
  (docs/DELIVERY.md).

## Hygiene in every change

- Every source file starts with a header: what it is, why it exists, where it came from (source
  repo, path and commit). Important blocks get inline comments.
- File ≤ 300 lines (a `*.test.ts` file 400, as eslint.config.js has it and docs/HANDBOOK.md
  says), function ≤ 60 lines, complexity ≤ 12. Split by responsibility.
- Before writing a helper, search for an existing one; name reused helpers in the report.
- No dead code, no unused variables or exports, no `console.log` outside the CLI scripts.
- Tests: every rule gets a test that would fail if it broke; coverage stays at 95 % or more of
  lines, branches and functions (CI fails below). No test written only for the number.
- Docs, header comments, `CHANGELOG.md`, `docs/BACKLOG.md` and `docs/OPEN.md` change in the same
  commit as the code. A closed backlog item moves to part two and names what closed it.

## Working cheaply

Owner decision of 2026-11-06: spend fewer tokens without testing or checking less. Owner decision
of 2026-11-23: these saving rules apply to every Seasonal project, this one included. What runs
locally, per pull request, nightly and before production is docs/HANDBOOK.md "Check tiers"
(DECISIONS K150): the single source; the rules below are the kit's part of it. Sabotage proofs only
for the security tests it names.

The check sheet, [docs/HOW-TO-CHECK.md](docs/HOW-TO-CHECK.md) (DECISIONS K156, owner decision of 2026-12-09):

- Read it before the first check of every task.
- What had to be searched, guessed or retried is written into it in the same commit.
- A sheet that does not answer is a defect of the sheet: fix the sheet.

Owner decision of 2026-11-25 (DECISIONS K82), for every Seasonal project:

1. Locally, before each push: the fast tests of the changed files, with the dot reporter, so a
   passing run prints almost nothing (`pnpm exec vitest run <files> --reporter=dot`); and when the
   change touches what a browser spec checks, that one spec file in one browser (about a minute),
   never the whole browser suite. A browser failure found only on GitHub costs a push, a wait and
   reading the run's log, again for every attempt.
2. On GitHub: the full checks (`pnpm verify`, the showcase) through the draft PR, which exists
   from the branch's first push.
3. Do not wait for CI between the pieces of a chain: look at the latest run once at the end of the
   chain and before every merge, and fix a red run on the same branch.
4. CI cancels a run that a newer push to the same work branch has replaced (`ci.yml`'s
   `concurrency`, not on `master`).
5. Never re-run a check on an unchanged tree.

And:

- Before a task's first push, and after every red security job, run `pnpm audit --audit-level high`
  (development dependencies included) and fix what it reports in the same push (DECISIONS K132);
  it is not a hook.
- Long logs (an install, a delivery proof, CI job logs) go to a file under `logs/` (git-ignored);
  read only the failing part (grep or tail), never the whole log.
- A change that can alter a screen is also looked at: its pictures at full size, by the author,
  before the owner tests (K171). Elsewhere check with assertions, and open an image only when an
  assertion cannot decide it. The showcase's `showcase/screens/` is
  git-ignored and never committed.
- When waiting for CI, use one blocking command (`gh pr checks <n> --watch`, or `gh run watch <id>`
  with its output in a file), not by polling.
- Read large files by searching first and reading only the lines needed.
- A flaky test is fixed at its cause the first time it flakes, not re-run.

## Git

- `master` is protected. Work on a branch, open a PR, merge only when every required check is
  green and the owner has approved; then delete the branch on origin and locally, so only
  `master` stays on origin. The one exception: during an unattended night, that night's
  morning-sheet branch (`night/<date>…`) stays on origin until its PR merges.
- Never force-push, reset published history or amend a pushed commit.
- Releases only as docs/RELEASING.md says (annotated tag on the merge commit).
- Run commands one at a time: one command per tool call, no chains with `&&`, `||`, `;` or `|`
  (the command guard below enforces it).
- `.claude/settings.json` is edited only when a task names the change; `.claude/settings.local.json`
  never.

## Command guard

A Claude Code PreToolUse hook, `.claude/hooks/command-guard.mjs` (registered in
`.claude/settings.json`, owner decision of 2026-12-03), enforces the command rules technically, for
every session in this repository, not only as instructions. It runs before the Bash, PowerShell,
Agent, Task and EnterWorktree tools and blocks (exit code 2, one line telling the agent what to do instead):

- a command with `&&`, `||`, `;`, a pipe `|` or a second line outside quotes (a heredoc is one
  command only when it is the only command); a `|`, `;` or `&&` inside quotes passes, except in the
  string a shell is given to run (`bash -c`, `sh -c`, `pwsh -Command`, `cmd /c`), which is judged as a
  command line of its own: a script file (`pwsh -File …`) takes its place;
- `git worktree` (any subcommand), also behind `git -C`, a path, a variable, `sudo` or a
  `bash -c "…"` string;
- `git push` with `--force`, `-f` (also in `-fu`), `--force-with-lease` or a `+refspec`, and
  `git filter-branch`, `git filter-repo` and `git replace`;
- the Agent and Task tools with `isolation: "worktree"`, and the `EnterWorktree` tool (since
  v0.53.0, owner decision of 2026-12-05);
- a chain, a worktree or a force-push inside a command substitution, `$(…)` or a pair of backticks
  (also inside double quotes; not inside single quotes): its text is judged as a command line of
  its own (since v0.53.0);
- a command it cannot read reliably (an unbalanced quote, a heredoc that does not end), and hook
  input that is not JSON: it fails closed.

Everything else passes. Its tests are `tests/command-guard.test.ts`, run with the other unit tests.
**A session loads the hook when it starts: restart the Claude Code chat once after it is merged**,
and after any change to the hook or its registration.

## Before reporting

Run `pnpm build`; `pnpm verify` is the pull request's (Working cheaply). Report short (K150): the
commits, the CI run and its result, what was checked locally, the open questions; a per-file line
table only for files that grew by more than 30 lines or crossed 300; what was removed, what was
reused and what was noticed but left alone, one short list each.
