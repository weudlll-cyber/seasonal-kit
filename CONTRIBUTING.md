# Contributing

Everything in this repository is English: code, comments, commit messages and docs. The rules for
Claude Code are in [CLAUDE.md](CLAUDE.md); they apply to human contributors too.

## Setup

Node 22 or newer (see `.nvmrc`), the pnpm version of `package.json` (`corepack enable`), and Docker for the
pre-commit secret scan.

```sh
pnpm install                 # runs no install script (pnpm-workspace.yaml ignoreScripts)
pnpm exec lefthook install   # the git hooks, by hand for that reason
pnpm verify                  # format check, lint, typecheck, tests with coverage gates
pnpm build                   # compiles src/ into dist/, which is committed
pnpm showcase:test           # every component in 5 viewports × 2 themes, with axe (docs/SHOWCASE.md)
```

## Branching

- `master` is protected (DECISIONS K13): no direct push, no force push, no deletion, for admins
  too. Every change is a branch (`feat/<topic>`, `fix/<topic>`, `docs/<topic>`, `chore/<topic>`)
  and a pull request; it is merged once every required check (`verify`, `osv-scanner`,
  `gitleaks`, `docs`, `analyze`, `showcase`; K19) is green on a branch up to date with `master`, every
  conversation is resolved and the owner has approved it, then deleted.
- Push after every commit, so the work is never only on one machine.
- Never force-push and never rewrite published history.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat(tokens): …`,
`fix(theme): …`, `docs: …`, `chore(ci): …`. Code, header comments, `dist/`, docs,
`CHANGELOG.md` ("Unreleased"), `docs/BACKLOG.md` and `docs/OPEN.md` change in the same commit.

The pre-commit hook formats the staged files with Prettier, then, side by side, lints them with ESLint (the rules of one file; the rules that need the type checker run in CI),
checks a staged `.css` file with stylelint (new findings only), runs the unit tests that import a staged
file and scans the staged changes with gitleaks. The whole typecheck, every test and the browser suite run
in `pnpm verify` and CI.

## Claude Code permissions

[.claude/settings.json](.claude/settings.json) holds the permissions of the kit's Claude Code
session. Without them the owner would be asked to approve the same safe commands again and
again. It is the standard file every project copies
([docs/templates/claude/settings.json](docs/templates/claude/settings.json)) with the kit's own
entries:

- **Allowed:** reading, globbing and grepping the source repositories, which are only read from
  here (`seasonal-bingo-royale`, `seasonal-mini-games`, `seasonal-entertainment`,
  `seasonal-spirits`; machine paths of the owner's computer). `gh api` on this repository only
  (`repos/weudlll-cyber/seasonal-kit/*`), to read check runs and to set and read master's branch
  protection. `gh release`, for the release notes of a tag, except deleting one. `docker run
--rm …`, a container that is removed when it ends: the security pass runs gitleaks and
  osv-scanner that way, with the images CI pins ([docs/security-pass.md](docs/security-pass.md)).
  No entry is there twice or under a wider entry of the same command.
- **Not allowed:** other `docker` commands and the PowerShell commands that stop and start
  processes. The kit runs no servers. The pre-commit hook's gitleaks container is started by
  lefthook, not by a Claude command.
- **Denied:** force-pushes, history rewrites, `git worktree`, deleting, renaming or archiving a
  repository, deleting a release (`gh release delete`; merging stays allowed), GraphQL
  (`gh api graphql`), every `DELETE` (`-X DELETE`, `-XDELETE`, `--method DELETE`,
  `--method=DELETE`), any call that puts an option before the path (`gh api -…`; the path always
  comes first, so the allow rule above decides which repository a call can reach), destructive
  `rm`, the OneDrive folder and every `.env` file but `.env.example`.

The command guard ([CLAUDE.md](CLAUDE.md), "Command guard") works beside the lists. The file changes
only when a task names the change. `.claude/settings.local.json` is never committed.

## Pull requests and review

Every pull request goes through the [code review checklist](docs/code-review-checklist.md); the
PR template links it. Releases follow [docs/RELEASING.md](docs/RELEASING.md).
