# Claude Code settings and command guard: the files every project copies

This folder is the one place every Seasonal project copies its Claude Code settings and its command
guard from (K273, owner decision of 2026-12-27). The kit's own `.claude/` files and these copies are
one content: change a guard file or its test in the kit only, then copy it again.

## Copy it

From the kit into the project, byte for byte (each file's header says "copied unchanged from
seasonal-kit; change it in the kit only"):

| From this folder                                                                                 | Into the project        |
| ------------------------------------------------------------------------------------------------ | ----------------------- |
| `command-guard.mjs`, `shell-scan.mjs`, `readOnly.mjs`, `envRead.mjs` (all four, the same folder) | `.claude/hooks/`        |
| `command-guard.test.ts`, `command-guard-readonly.test.ts`, `command-guard-secrets.test.ts`       | `tests/`                |
| `settings.json` (the shared part, below)                                                         | `.claude/settings.json` |

Restart the Claude Code chat once after the hook changes: a session loads the hook when it starts.

**Where the three tests go.** The table's `tests/` is the usual folder, not a rule: they go where the
project runs its tests, so that its CI runs them with the rest and a failing guard turns a pull request
red. Their imports read `../.claude/hooks/...` and `../.claude/settings.json`, so the folder is one level
under the project's root, next to `.claude/`, and the tests are copied byte for byte, never edited to
another depth. If the project's test runner does not already include that folder (a vitest or jest
`include` that names `src/` or `server/` only, a workspace whose tests live in a package), add the folder to
the runner's `include`, and check that `pnpm test` (or the project's own command) lists the three files; do
not move them to a folder the runner reads by changing their paths. Tests that no run executes guard
nothing: the website's adoption of the guard showed that the runner's folder, not the table, decides where
they go.

**`settings.json`** registers the guard (PreToolUse, matcher `Bash|PowerShell|Agent|Task|EnterWorktree`)
and holds the permission lists every project shares: the allow list, the deny list (force-push,
history rewrite, worktrees, deleting or renaming a repository, deleting a release, `gh api` graphql and
DELETE, destructive `rm`, the OneDrive folder, every `.env` file but `.env.example`). The project
changes only what is its own, and nothing in the deny list:

- the repository name in `Bash(gh api repos/weudlll-cyber/<repo>/*)`;
- the `Read`, `Glob` and `Grep` entries for the sibling repositories it reads (machine paths of the
  owner's computer, kept as they are);
- the `Bash` entries for its own scripts and tools (a `docker compose` or `docker ps` it does not use goes).

A project's tests `command-guard.test.ts` also read its `settings.json`: the registration must be there,
`gh release delete` must be denied, and no allow entry may be twice in the list or covered by a wider
entry of the same command.

## What the guard does

It runs before the Bash, PowerShell, Agent, Task and EnterWorktree tools and blocks, with one line telling
the agent what to do instead:

- a chain of commands (`&&`, `||`, `;`, a pipe, a second line, a background `&`) unless every command in
  it, and in a `$(...)` inside it, is on the read-only list below and no redirection writes a file
  (`2>&1`, `2>/dev/null` and `<file` are fine); anything else in a chain is "run X alone";
- `git worktree` (any form), the EnterWorktree tool, an agent with `isolation: "worktree"`;
- `git push` with `--force`, `-f`, `--force-with-lease` or a `+refspec`, `git filter-branch`,
  `git filter-repo` and `git replace`;
- a reading command given a `.env` file: cat, head, tail, less, more, type, Get-Content, grep, rg, sed,
  awk, cp and the like, also in a pipe, a substitution or a shell string, as `< .env`, as a glob that
  matches one (`.env*`), or as `git show HEAD:.env`; `.env.example` stays readable; the first word of
  a search command that is not an option is its pattern, not a file;
- a git option or setting that runs a program or that the guard cannot read: `-c` of a key that is not
  harmless (core.pager, core.sshCommand, alias.\*, credential helpers ...), `--config-env`,
  `--exec-path=`, a `git config` that writes such a key or edits a file, `--upload-pack`,
  `--receive-pack`, `--exec`, `--extcmd` (also abbreviated), `clone -u` and `clone -c`, `rebase -x`,
  `difftool -x`, `submodule foreach` and `bisect run`; the harmless keys are core.quotepath,
  core.autocrlf, core.safecrlf, core.filemode, core.longpaths, core.ignorecase, user.name, user.email,
  advice.\*, color.\*, commit.gpgsign, tag.gpgsign, init.defaultBranch, pull.ff, pull.rebase,
  push.default, push.autoSetupRemote and fetch.prune;
- a command it cannot read reliably (an unbalanced quote, a heredoc that does not end) and hook input
  that is not JSON: it blocks what it cannot judge.

## The read-only list (what may be chained)

| Allowed in a chain                                                                                                              | Only when                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ls cat head tail wc grep egrep fgrep cut tr echo printf pwd which stat basename dirname realpath diff du df tac nl whoami uname | any arguments (and `$x` or `$(...)` as arguments)                                                                                                                                                                                                                                                                                                                                                 |
| sort                                                                                                                            | no `-o`, `--output`, `--compress-program` (also abbreviated, as `--out`)                                                                                                                                                                                                                                                                                                                          |
| uniq                                                                                                                            | at most one file (a second one is the output)                                                                                                                                                                                                                                                                                                                                                     |
| find                                                                                                                            | no `-exec -execdir -ok -okdir -delete -fprint* -fls`                                                                                                                                                                                                                                                                                                                                              |
| rg                                                                                                                              | no `--pre`, `--hostname-bin`                                                                                                                                                                                                                                                                                                                                                                      |
| sed                                                                                                                             | `-n -E -r -e` only; scripts `Np`, `N,Mp`, `/re/p`, `d`, `q`, `=`, `s/a/b/flags` (no `w`, `e`); no `-i`, `-f`                                                                                                                                                                                                                                                                                      |
| date, file                                                                                                                      | no setting the clock (`-s`, a bare number); no `file -C` or `--compile`                                                                                                                                                                                                                                                                                                                           |
| git                                                                                                                             | status log diff show grep ls-files ls-tree rev-parse rev-list blame shortlog describe cat-file name-rev merge-base for-each-ref show-ref diff-tree; `branch` and `tag` list forms; `remote -v` / `get-url`; `config --get/--list`; `stash list/show`; global options only `-C dir`, `--no-pager`, `-P`, `--no-optional-locks`; never `-c`, `--output`, `--ext-diff` (also abbreviated), `grep -O` |

An argument the shell changes before the command sees it is refused for every command but the first
row: `$x`, `$(...)`, a `$'...'` word, a brace list that makes an option (`-{delete,}`).

Not allowed in a chain: node, python, awk, pnpm, npm, npx, gh, tee, xargs, cd, `git worktree`, any git
command that writes, a path or wrapper before a name (`./ls`, `sudo`, `env`, `FOO=1 ls`), a redirection
into a file, `<(...)`. Run those alone, one per call.
