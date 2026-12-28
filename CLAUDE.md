# CLAUDE.md — Working rules for the kit

Every Seasonal game depends on this repository. It is held to a stricter standard than any
single game: security, hygiene, docs and tests (docs/DECISIONS.md, 2026-11-20).

## The shared rules

The rules that apply to every Seasonal project are in one place, [docs/HANDBOOK.md](docs/HANDBOOK.md)
(owner decision of 2026-12-22, K208). Read these sections before a task: "Working rules for every project", "Working principles", "How we
work", "The working routine for faults", "How we check", "Check tiers", "A screen meant to fit". Then read the
check sheet [docs/HOW-TO-CHECK.md](docs/HOW-TO-CHECK.md) before the first check. This file holds only what
is the kit's own. Everything in this repository is English.

## Source of truth

- Owner decisions live only in `docs/DECISIONS.md`, as dated facts. Do not reverse one without a
  task that says so; a new decision is added there in the same commit as the work it governs. Settled
  decisions (K1 to K189) are in `docs/archive/DECISIONS-archive.md`; older release sections of
  `docs/DELIVERY.md` are in `docs/archive/DELIVERY-archive.md`.
- The season colours come from the website (`seasonal-entertainment` `client/src/styles/tokens.css`,
  master). They are never edited here by hand; CI compares them.
- The source repositories (`seasonal-mini-games`, `seasonal-bingo-royale`, `seasonal-entertainment`,
  `seasonal-spirits` (Seasonal Party) and `seasonal-cases`) are read-only from here: read committed
  state with `git fetch` and `git show origin/<branch>:<path>`, never check out or write there.
  Something there that looks wrong is reported, not changed.
- A need only this repository's game has is reported as a "Kit finding", not built around.

## What goes into the kit

- Only what a game uses: no exported item that no game uses, no file copied "for later". The one
  exception is a block on the block list (K263): it is allowed before a game uses it, and proven on the
  kit's own showcase screen. Other new kit parts: none after v0.66.11, only fixes and simplification (K210).
- Every block goes through four steps (K263, docs/HANDBOOK.md "Building blocks"):
  1. A removal list before building: per project, file by file, which own build the block replaces and
     what the project still supplies (content only, no layout).
  2. Built clean: one cause per rule, no special case for one game, no game name in code, no forced
     override (`!important`) unless the kit states why, no value that is right at one window size only;
     the git history is checked first, and where a spot was patched before it is rebuilt at its cause.
  3. Proven: usage note and minimum space in the HANDBOOK, kit unit tests, a showcase screen, and the
     sweep checks the minimum space.
  4. Adoption: each project switches and deletes its own build in the same change; nothing old stays
     beside it.
- Shared CSS classes and keyframes are `sk-` prefixed, and so is every data attribute the kit sets or
  reads, as `data-sk-…` (tests/prefix.test.ts; only `data-testid` and `data-theme` stay as they are,
  K31). Game-specific parts (arena tokens, a game's own animations) stay in the game.
- No runtime dependencies. A new devDependency is pinned exactly and named, with its reason, in the PR.
- No install or build script runs on a game's install: `dist/` is compiled and committed
  (docs/DELIVERY.md).

## Hygiene in every change

- Every source file starts with a header: what it is, why it exists, where it came from (source repo,
  path and commit). Important blocks get inline comments.
- File about 300 lines (a `*.test.ts` file 400, as eslint.config.js has it), a guide and no wall (owner decision of 2026-12-24): split by responsibility, but where a file is clearer longer it carries `/* eslint-disable max-lines -- <reason> */` as its first line with a real reason, and no name is shortened and no line merged only to get under it; function ≤ 60, complexity ≤ 12.
  Split by responsibility.
- Before writing a helper, search for an existing one; name reused helpers in the report.
- No dead code, no unused variables or exports, no `console.log` outside the CLI scripts.
- Tests: every rule gets a test that would fail if it broke; coverage stays at 95 % or more of lines,
  branches and functions. No test written only for the number. Sabotage proofs only for the security
  tests the HANDBOOK names.
- Docs, header comments, `CHANGELOG.md`, `docs/BACKLOG.md` and `docs/OPEN.md` change in the same commit as
  the code. A closed backlog item moves to part two and names what closed it.
- A change that can alter a screen is looked at: its pictures at full size, by the author. The showcase's
  `showcase/screens/` is git-ignored and never committed.

## Git

- `master` is protected. Work on a branch, open a PR, merge only when every required check is green and
  the owner has approved. A branch lives as long as one task and is merged when the task is finished and
  checked (K211); then delete it on origin and locally, so only `master` stays on origin.
- Never force-push, reset published history or amend a pushed commit.
- Releases only as docs/RELEASING.md says (annotated tag on the merge commit).
- One command per tool call; read-only commands (git status, log, diff, show, grep, ls, cat, rg, wc and
  similar) may be chained. Anything that changes state stays one command (K214).
- `.claude/settings.json` is edited only when a task names the change; `.claude/settings.local.json`
  never.

## Command guard

A Claude Code PreToolUse hook, `.claude/hooks/command-guard.mjs` with `shell-scan.mjs`, `readOnly.mjs` and
`envRead.mjs` (registered in `.claude/settings.json`), enforces the command rules for every session in this
repository (tests: `tests/command-guard.test.ts`, `tests/command-guard-readonly.test.ts` and
`tests/command-guard-secrets.test.ts`). It runs before the Bash, PowerShell, Agent, Task and EnterWorktree
tools and blocks, with one line telling the agent what to do instead:

- a command that changes state and is chained (`&&`, `||`, `;`, a pipe or a second line outside quotes); read-only
  commands may be chained;
- `git worktree` (any subcommand, however reached), the Agent and Task tools with `isolation: "worktree"`, and
  `EnterWorktree`;
- `git push` with `--force`, `-f`, `--force-with-lease` or a `+refspec`, and `git filter-branch`,
  `git filter-repo` and `git replace`;
- a reading command (cat, head, tail, less, type, Get-Content, grep, rg, sed, cp and the like) given a `.env`
  file, also in a pipe, a substitution or as `< .env`; `.env.example` stays readable;
- a git option or setting that runs a program or that it cannot read: `-c` of a key that is not harmless,
  `--config-env`, a `git config` that writes such a key, `--exec`, `--upload-pack`, `submodule foreach`,
  `bisect run`;
- the same things inside a command substitution or behind a wrapper with options (`env -i`, `sudo -u x`),
  and a command it cannot read reliably, nested more than three deep included (it fails closed).

The guard files and their three tests are copied unchanged to every project from `docs/templates/claude/`
(with the standard `settings.json` and the notes on what a project may change); they are changed in the kit
only.

**A session loads the hook when it starts: restart the Claude Code chat once after it changes.**

## Before reporting

Run `pnpm build`; `pnpm verify` is the pull request's (HANDBOOK "Check tiers"). Report short: the
commits, the CI run and its result, what was checked locally, the open questions; a per-file line table
only for files that grew by more than 30 lines or crossed 300; what was removed, what was reused and what
was noticed but left alone, one short list each.
