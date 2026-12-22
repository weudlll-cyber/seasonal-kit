# Handbook: how we build a Seasonal game

One place for every new game, and for every game that changes. Each rule names where it is
enforced: a CI job (`.github/workflows/ci.yml`), a lint rule (`eslint.config.js`), a test, a
git hook (`lefthook.yml`) or a working rule (`CLAUDE.md`). A rule enforced only by a working rule
is checked in review (`docs/code-review-checklist.md`). This handbook says how to build a game;
how a game is embedded in the website is the website's own docs, linked in the last section.

**Keeping it current.** Every kit release updates this handbook in the same PR where its parts or
rules change (K51, [RELEASING.md](RELEASING.md) step 1). **Every rule names its check.** Where
a test makes no sense, the row says why and that review checks it (K52).

## Working principles (K169)

Five principles that every game, the kit and the website follow, on every topic (owner decision
of 2026-12-10). On 2026-12-08/09 each game solved the same need (fitting every window) on its
own, every own solution broke at another size, and fixes were piled on symptoms: it cost days.

1. **One solution for everyone.** A need that more than one project has is solved once, in the
   kit (or in the website, for the website's own things). No project builds its own workaround;
   a missing piece is reported as a "Kit finding", not built.
2. **The goal in numbers first.** A recurring topic first gets a measurable target the owner
   sets (for example: text at least 14 px; the docked strip 100 to 190 px; fits from 1024 x 600
   up). Then it is built, and everyone measures against the same target.
3. **Compute and look** (amended 2026-12-12, K171). A solution holds by construction: numbers
   say whether a rule holds. The kit proves it once, with seeded samples and the hard cases; a
   project checks that it uses the solution. A person looking at the full-size picture says
   whether it makes sense, and a green measurement never replaces that look ("A played match
   proves it" below). Ever longer scans of cases are not a fix.
4. **Cause before fix.** A finding is traced to its cause before anything changes; the same
   symptom is not patched in several places.
5. **Done means frozen.** When the target is met and the owner has seen it, the topic is frozen:
   new wishes are collected, and only a defect is fixed ("The working routine for faults", K182).

The first application is the fit: no game-own size rule ([K155](DECISIONS.md)), the check sheet
([K156](DECISIONS.md), [HOW-TO-CHECK.md](HOW-TO-CHECK.md)) and the fit's guarantee
([K168](DECISIONS.md), "A screen meant to fit" below). Enforced by review
(`docs/code-review-checklist.md`) and by the working rule in `CLAUDE.md`; a test cannot say
whether a need was solved twice.

### A player's name (K177)

Where a player's name is shortened for lack of room, **at least its first 10 characters are always
visible**. A name of 10 characters or fewer is always whole. Past 10 characters an ellipsis may
follow, with the full name as tooltip and accessible name. A game holds this for its own parts; the
kit holds it for the header's account chip, a plain list's row and the closed chat bar
(`showcase/names.spec.ts`, a 30-character name from 320 px upwards, also with 32 px text). The result
headline is shown whole, so a name anywhere in it is seen (since v0.64.0).

### Where a part stops shrinking or growing (K171)

Every rule that lets a part shrink or grow (a fit, a floor, a strip, a dock, a canvas-like part)
states the point where it stops: big enough to read as itself, or not shown. A rule without a
stop point is a defect of the rule. A game states it for each of its own parts; the kit's rules:

| Part                                                      | Shrinks or grows             | Stops at                                                                                                  |
| --------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| Screen fit (`--fit`, `src/fit.ts`)                        | down and up                  | 0.6 to 1.5; at 0.6 and still over, the screen scrolls as a whole (K168)                                   |
| Scaled text (`--sk-fit-font-size-*`, `css/fit.css`)       | with the fit                 | never under 14 px (display 24 px), never past the next larger size                                        |
| Rows, badges, targets (`css/fit.css`)                     | floors                       | rows 22 px, badges 14 px, touch targets 44 px (24 px in a dense list)                                     |
| Game bar, phase strip, app header (`--sk-bar-scale`)      | up only                      | 1 to 1.5                                                                                                  |
| App header's steps and items (`useHeaderFold`)            | give way                     | step badges: all, the first, none (still read out), then the Menu; the brand never under its longest word |
| Phone game bar and back link (`css/bar.css`, `shell.css`) | words give way               | the words are not shown (still read out); the buttons stay 44 px                                          |
| Phase strip's parts (`css/bar.css`)                       | wrap                         | a part never under its own words; a second row                                                            |
| Docked chat strip (`--sk-dock-strip-height`, K159)        | a game's choice              | 100 to 190 px                                                                                             |
| Call slot (`src/callSlot.ts`)                             | fixed forms                  | 338 x 190, 267 x 100, a 48 px column or bar, 16:9 on a phone; hidden without a call                       |
| Phone's open chat on a short window (`css/dock.css`)      | shrinks                      | its head, a gap and one line of a message                                                                 |
| "More below" (`css/scroll-box.css`, K170)                 | strip 1.375rem               | the words whole in the strip, or not drawn (bottom edge out of view, or no anchor positioning)            |
| Whole rows in a list box (`src/wholeRows.ts`, K173)       | the view ends at a whole row | at least one whole row; if not one fits, nothing is cut and the box scrolls                               |
| Result's placings and reveal (K138)                       | the reveal gives way first   | header and 3 rows whole; the reveal at least 4rem; then the result scrolls                                |
| Result headline (`css/frames.css`)                        | shrinks with the fit         | 14 px; always whole, as many lines as its words take                                                      |
| Start card (`css/frames-start.css`)                       | with the fit and the window  | icon at least 2.5rem, title at least 16 px                                                                |
| A box that scrolls (`css/scroll-box.css`)                 | the game's layout            | one row and its "More below" strip (44 px), where the box has no `min-height` of its own (or 0)           |
| Glossy ball (`css/ball.css`)                              | with the fit                 | 1.5rem (24 px), the phone's small ball                                                                    |
| Phone's open chat on a tall window (`css/dock.css`)       | shrinks above a keyboard     | its head, a gap and one line of a message                                                                 |
| Closed chat bar's newest line (`css/dock.css`)            | ellipsis                     | 6em, or 60 % of the bar where that is less                                                                |

The figure's size is the game's own number, so the game states its stop.

## The first day

From an empty repository to a skeleton whose every check is green before the first game feature.
The template is the newest game that has the files: **Seasonal Cases** (`master` `073f9ad`), read
from its `origin/master`; for what Cases lacks (`.gitleaksignore`, `Dockerfile`, `ops/`) the
later pins are in **Seasonal Mini Games** (`0bed072`).

1. **Protect the repository** as the kit's is: `master` takes changes by pull request only, with
   the checks required and the branch up to date, 0 required approvals (the owner approves and
   merges), conversations resolved, admins included, no force-push, no deletion (K13); the
   kit's showcase run is a required check (K19), a game's full browser suite is not (K106);
   merge commits only,
   the branch deleted after a merge, `v*` tags immutable, vulnerability alerts on, no wiki and no
   Projects, actions pinned to commit SHAs (K24; the settings as read back are in
   [RELEASING.md](RELEASING.md)).
2. **Copy the skeleton from Cases:** `.github/workflows/ci.yml`, `codeql.yml`, `browsers.yml` and
   `.github/actions/setup`; `lefthook.yml`; `renovate.json`; `eslint.config.js`,
   `prettier.config.js`, `tsconfig.base.json`, `tsconfig.bundler.json`, `tsconfig.json`,
   `vitest.config.ts`, `pnpm-workspace.yaml`; `.editorconfig`, `.gitattributes`, `.gitignore`,
   `.npmrc`, `.nvmrc`, `.prettierignore`, `osv-scanner.toml`; `LICENSE`, `CLAUDE.md`,
   `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, and `docs/DECISIONS.md`, `docs/BACKLOG.md`
   and `docs/OPEN.md`. The copied `ci.yml` must follow the CI trigger rule of "How we work"
   (push only for `master`); Cases' file does not yet.
3. **Pin the kit by tag** in `package.json` (see "The repository and the kit"), and take the
   stylesheets and parts the game uses from it.
4. **Plan for Docker on the server.** Every game runs in Docker there, as the website, Bingo Royale
   and Mini Games do (K76): a `Dockerfile`, `ops/compose.yml` and the database in a container, from
   Mini Games while Cases has none.
5. **One first PR** carries the skeleton; it merges when every required check is green and the
   owner has approved. Cases' `pnpm verify` (format check, lint, typecheck, test and the kit's
   version check) is the one command that must pass before every report.

| Rule                                               | Held by                                                                                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The settings of step 1 are on GitHub.              | The repository's settings, read back in [RELEASING.md](RELEASING.md); review: a test cannot read them from the repository's files                         |
| The skeleton's files of step 2 are the template's. | The first PR's CI (`verify`, `osv-scanner`, `gitleaks`, `docs`, `analyze` in the kit; the template's `ci.yml` in a game); review for which file is needed |

**The stack as the games' repositories record it** (the pin is in the file named; the games
differ in patch versions, and where they do the later pin is Mini Games', and the kit's own where it
is later still is named; nothing is decided here):

| Part             | Choice                                                                                                                                                                    | Pinned in                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Language         | TypeScript 5.9.3, ES modules                                                                                                                                              | root `package.json` (`typescript`, `"type": "module"`), `tsconfig.base.json`                   |
| UI               | React 19.3.1 and react-dom, built with Vite (8.3.4 Cases and Bingo; 8.3.8 Mini Games; 8.4.0 the kit)                                                                      | `apps/web/package.json`                                                                        |
| Server           | Fastify (5.12.7; Mini Games 5.12.8), Socket.IO 4.8.4, zod 4.6.7                                                                                                           | `apps/server/package.json`                                                                     |
| Database         | PostgreSQL 17 (image by digest) with `pg` 8.23.1 in Bingo and Mini Games; Cases still installs a local PostgreSQL role or takes a database URL, and moves to Docker (K76) | `ops/compose.yml` (Bingo, Mini Games); `deploy/install.sh` (Cases); `apps/server/package.json` |
| Package manager  | pnpm 12.14.0 (Bingo, Cases, Seasonal Party); 12.21.0 (Mini Games); 12.23.0 (the kit)                                                                                      | `packageManager` in the root `package.json`                                                    |
| Node             | 22 (`engines.node` `>=22`); `.nvmrc` `22` (Bingo, Cases), `v22.23.5` (Mini Games); image `node:22-alpine` by digest                                                       | `package.json`, `.nvmrc`, `Dockerfile` (Mini Games)                                            |
| Tests and checks | Vitest 5.0.5 (Mini Games 5.1.1), Playwright 1.64.1 (1.65.1), ESLint 10.13.0 (10.15.0), Prettier 3.9.10 (3.10.1), lefthook 2.2.2 (the kit: Vitest 5.1.2, lefthook 2.2.4)   | root `package.json` devDependencies                                                            |

The website is a different stack (JavaScript on Node `v26.13.1`, npm), pinned in its
`package.json`; a game does not copy it.

## How we work

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Enforced by                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| The owner decides. A decision is written down as a dated fact, never as a quote, in the repository's `docs/DECISIONS.md`, in the commit of the work it governs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | CLAUDE.md "Source of truth"                                                                                       |
| Planning happens in the Seasonal Entertainment planning chat. It writes one English task block per session; the session does that task and no other.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | DECISIONS K25; CLAUDE.md                                                                                          |
| Every game speaks English to its players (decided 2026-11-24, K53).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | review: no test can tell a language; the game's e2e reads its own texts                                           |
| Every game is licensed AGPL-3.0-or-later (decided 2026-11-24, K54): a `LICENSE` file with the AGPL's text and `"license": "AGPL-3.0-or-later"` in `package.json`. The Luxora Grotesk font is the one exception, shipped under the owner's approval (K8).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | review; the kit has no test for another repository's licence (none found)                                         |
| Everything in a repository is English: code, comments, commit messages, docs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | CLAUDE.md "Language"                                                                                              |
| Every game has a one-command install and an operator guide (decided 2026-11-26, K86). **`ops/install.sh`:** one command installs the game on Ubuntu 24.04, in Docker, standalone or inside the website; it asks only what it cannot find itself (the operator's contact address through the kit's `sk_operator_email`), can be re-run and keeps earlier answers, and ends with a check through the game's `/readyz` (and through the website in website mode). The kit's ops parts (backup, route file, operator address) are used, not copied. **`docs/operator-guide.md`:** written for an owner who is not technical, works from a Windows PC and copies commands exactly. Sections, in this order: what to prepare; install standalone; install inside the website; update; backup, restore and the drill; uninstall; when something fails. Every command in a box exactly as typed; `<...>` for the owner's own value. The worked example is Mini Games' [operator guide](https://github.com/weudlll-cyber/seasonal-mini-games/blob/ae8fe40/docs/operator-guide.md) (linked, not copied; it has no uninstall section there). | review; the "Before production" rehearsal follows the guide word for word                                         |
| CI runs on push only for `master` (after a merge) and on `pull_request` against `master`; a work branch has a draft PR from its first push, so each push is checked exactly once. Schedules and `workflow_dispatch` stay allowed (K80).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | review                                                                                                            |
| `master` is protected. Work happens on a branch and goes in through a PR; a PR merges only when every required check is green and the owner has approved, as a merge commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | branch protection (K13, K19); the repository's settings (K24, RELEASING)                                          |
| Push always: every commit is pushed, so nothing lives only on one PC.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | CLAUDE.md; the night's morning sheet                                                                              |
| After a merge the branch is deleted on origin and locally; only `master` (and, during a night, its sheet branch) stays on origin.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | `delete_branch_on_merge` (K24); CLAUDE.md "Git"                                                                   |
| After a merge, CI on the merge commit is checked (`gh run list --branch master`) before the next merge and before the report; if it is red, master is fixed first, on a new branch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | RELEASING step 6 (the kit); Bingo's CLAUDE.md "Testing" and "Git"; review: what a session checks cannot be tested |
| How a session checks its work, and what it reports: [How we check](#how-we-check) (K82, K110).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | see there                                                                                                         |
| The report names, per file, the lines before and after, what was removed, what was reused and what was noticed but left alone, the coverage and the CI results (Bingo's also names what was extracted).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | CLAUDE.md "Before reporting"; Bingo's CLAUDE.md "Before reporting"; review: a report is read, not run             |
| Never force-push, never reset published history, never amend a pushed commit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | branch protection; CLAUDE.md "Git"                                                                                |
| A night runs as a chain of pieces: after each piece commit, push and update the night's morning sheet (`docs/NIGHT-<date>.md`: done, running, open, the owner's word, the SHAs, where to resume).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | the night's task block; CLAUDE.md                                                                                 |
| Screenshots are never committed and never pile up: each run deletes the last run's first.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `.gitignore`; the showcase's global setup (K16)                                                                   |
| One command at a time; no chains with `&&`, `;` or `\|` unless one tool needs the pipe.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | CLAUDE.md "Git"                                                                                                   |
| The other repositories are read-only from a session: read with `git fetch` and `git show origin/<branch>:<path>`; something that looks wrong there is reported, not changed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | CLAUDE.md "Source of truth"                                                                                       |

## The working routine for faults (K182)

Owner decision of 2026-12-14, for the kit and every game.

- A fault found during the work is fixed right away, not reported. A report comes only when no known
  fault is left. A cosmetic fault is a fault and is fixed too.
- When a fault appears, first check whether the last change caused it. If so, that change is reworked
  so that the old fault stays fixed and the new one is gone. Never a patch on top.
- Before a spot is repaired, its git history is read. A spot repaired more than once is reworked at
  its cause.
- After each change, a small test of exactly what changed: the unit tests of the touched files, and
  the changed part on one screen at the three windows. One larger test comes at the end, only when
  every small test passes. No played matches and no long runs for it.
- A matter for the owner (a change of how screens look at rest, or whether something is meant) does
  not stop the work: that item stays as it is, everything else is finished, and the report ends with
  it as a question, with its picture and a proposal.
- The kit has no solution for a single game. Every fix is general, so the fault is gone in every game
  that uses the part. Where a game uses a kit part wrongly, that goes on the game's list in the
  report, not into kit code.
- The owner's windows are 1280x630@1.5, 1279x663@1.5 and 390x844.

Checked by review; a test cannot say in which order a session worked.

### The nightly runs (K186)

Owner decision of 2026-12-15, for the kit and every game.

- **Nightly runs always check the current state.** Every nightly workflow (the browser suite in every
  browser the project supports, the played match, the layout sweep, the security and quality jobs) runs
  on `master` with the kit version `master` uses. When the kit version changes, a workflow that names a
  kit version (`uses: weudlll-cyber/seasonal-kit/.github/workflows/<name>.yml@<tag>`) moves to it in the
  same change; Renovate keeps such pins current as well (`renovate.json`, its regex manager), so none
  falls behind again.
- **Every order starts with the last nightly runs.** Before any other work, the results of the last
  night's scheduled workflows are read (`gh run list --event schedule`, per workflow). Anything red, and
  every finding a nightly run lists, goes on the order's fault list and is fixed under the routine above,
  not reported apart. A run that could not run at all (install, timeout, runner) is an obstacle and is
  removed.
- The kit's own nightly runs: CI's schedule (the season check and every job), the sweep and the fit's
  guarantee, the static and knip checks, the Firefox and WebKit showcase (`browsers.yml`), CodeQL weekly.
  The kit has no game, so no played match; its Chromium showcase is a check of every pull request.

Checked by `tests/renovate.test.ts` (the pins) and by review (the order of work).

### Checking a release in the real games (K201)

Owner decision of 2026-12-18, applied from v0.66.5.

- **Reproduce first.** A finding is fixed only after the kit has seen it in that exact state (screen, mode,
  player count, window) in a scratch clone of that repository on its current working branch. If it cannot be
  reproduced, the exact state is asked for in the questions at the end of the report; "nothing to do" is never
  concluded from a different setup.
- **The final check is in the real users.** After the kit's own small tests, Bingo, Mini Games, Cases and the
  website are cloned into scratch folders on their current working branches, the new kit build is put in, and
  their review pictures are made for the screens that use a changed kit part, at the owner's three windows
  only (1280 x 630 and 1279 x 663 at 1.5, 390 x 844). A shared part is checked in every repository that uses
  it (found by search, not remembered); a repository that uses none has no picture, and DELIVERY says so.
  Every picture is looked at full size. No played match, no long run, no other size or browser.
- **A table of fit scales, and every drop explained (v0.66.11).** The final check compares the fit scale of
  every screen it makes (`measures.json`) with the previous release's and with the one before it, in one
  table: screen x window x kit. A scale that is lower than the previous release's is a fault to fix or to explain
  with the used height against the room; it is never passed over because the pictures look whole. A scale can
  differ between two runs of the same kit (a game's tie order or content changes the least height of a list:
  Mini Games' Seasonal Target standings gave 0.76 and 0.60 on one build), so a difference is run again at least
  three times on both builds before it is attributed to the change. A single run per screen is no comparison
  (the v0.66.9 and v0.66.10 checks saw a changed standings panel once and did not repeat it).
- **Nothing is written to those repositories.** Scratch clones only, on the kit's own ports and folders, no
  `.env`, no development database (a scratch PostgreSQL in Docker on a free port, or the game's own
  in-memory test server). A game's own fault goes into the report as a note for that game; a fault of the
  kit is fixed before the release.
- **DELIVERY states it per repository**: "checked in <repository> at <branch> <commit>: screens …, no fault",
  or the note for that game. The games adopt on that statement without a test of their own. When the scratch
  clones are done, they and their pictures are deleted.

Checked by review; a test cannot say what was cloned.

## How we check

The one place for the working rule (owner decisions of 2026-11-06, 2026-11-23, 2026-11-25 (K82)
and 2026-11-27 (K110); every Seasonal project). Which events start CI is K80, in the table above.
A game takes this section into its own `CLAUDE.md` with its next kit move.

**Why it is written down.** Until 2026-11-25 there was no shared rule: a task asking for "each
piece with its own check" was read as a full check after every piece, and "the full checks run only
on GitHub" does not mean waiting for GitHub after each push. Without an explicit rule a session
checks too much. **"Done" for a piece means built, pushed and quick-checked.**

### Under the website's policy (since v0.64.6, K192)

The website answers with `style-src 'self'`: a style attribute, written in markup or by script, and a
style element are refused. Kit code writes styles through the CSSOM (`el.style.setProperty`,
`el.style.cssText`) or a constructed stylesheet, never `setAttribute('style', …)`. Every showcase and
browser spec takes `test` from `showcase/csp.ts`: the built showcase and a spec's own page run under
the policy, and a violation fails the test (`tests/inline-style.test.ts` keeps both).

### The way games use it (since v0.65.0, K194)

- A release's DELIVERY section starts with whether anything visible changes and which screens a game must look
  at when adopting; "nothing visible" when so. Since v0.66.3 the file ships in the package
  (`node_modules/@seasonal/kit/docs/DELIVERY.md`), so a game finds each release's steps beside the code it installed.
- The kit tests the way games use it: under `style-src 'self'`, in Firefox and WebKit, at a large root font,
  with a game's own content in kit parts.
- Comparisons after a change use fixed, hardest test data. The nightly runs add one random case per game a
  night; a case they find goes into the fixed data, which stays small; a nightly run stays within about one
  hour.
- A game that needs something the kit lacks reports it before building it.

### A played match proves it (K171)

Owner decision of 2026-12-12, for the kit and every game. A change that can alter a screen is
proven by **one played demo match that is watched all the way through and looked at**, not by
measurements of single screens at chosen moments: a fixed moment is a sample and can miss a fault
that appears later.

- **The match.** Animations on (reduced motion only as a case of its own), lobby to final result,
  in every role (player, player out, spectator, host), at 1280 x 630 at 150 %, 1279 x 663 at
  150 % and 390 x 844, captured as the page really renders there.
- **The demo match forces the hard cases** instead of hoping for them: every seat taken (about 30
  players), the longest allowed names, the viewer's own row last so that it is pinned, a full
  live feed.
- **The probe follows the whole match:** every 5 seconds and at every change of phase. Every
  finding comes with its match time and a picture.
- **Pictures for the eye** at every change of phase and at the end of each phase (when lists are
  fullest), plus a short frame sequence for anything that moves. Every picture is looked at at
  full size by the author, then by the planner, before the owner tests.
- **Only the last run's pictures are kept:** a new run deletes the earlier ones, on GitHub and on
  the owner's disk. The full sweep runs only at night. (This replaces the rule of 2026-12-10 that
  the 150 % windows run only nightly.)
- A docs-only change, or one that cannot alter a screen, needs no match; the report says why.
- **A repair must not create a new fault** (owner decision of 2026-12-13, K175). Every played-match run is
  compared with the previous run of the same game and branch (sk-play does it). A NEW finding counts
  as caused by a change since that run: the author names the commit and line and reworks that change
  so that the old fault and the new one are both fixed, with no second patch on top. The report of
  every run that can alter a screen carries the table, the causes of the NEW findings and the counts by
  kind. The owner tests only a state whose last run has no NEW finding and no known fault at the
  owner's windows.

### The played match: sk-play (since v0.61.0, K172)

The tool for the rule above. A game's own browser test calls `playMatch` (`@seasonal/kit/testing`)
with a play script; sk-play opens every role in every window with animations on, follows the match
and writes one picture page. It never fails for what one run shows; since v0.63.0 it compares the run
with the previous one of the same branch and fails for a NEW finding.

**What a game provides.**

1. **A demo match on its test server** with the hard cases built in: every seat taken (about 30
   players, the others as bots or scripted players), the longest allowed names, the viewer's own row
   last so that it is pinned, a full live feed. Made-up names and data only (the repositories are
   public, so are a run's pictures).
2. **One button on its test server that starts that match**, so the owner watches a whole match on
   their laptop and phone. The play script presses the same button.
3. **The play script and its spec** (`e2e/play.spec.ts`), and the script `"play"` in
   `package.json` that runs that spec alone under Playwright, whose `webServer` starts the test
   server:

```ts
import { test } from '@playwright/test';
import { playMatch, type PlayScript } from '@seasonal/kit/testing';

const script: PlayScript = {
  game: 'bingo',
  // host, player, player out, spectator: `open` signs the role in and brings it to the lobby.
  roles: [
    {
      name: 'host',
      open: async (page) => {
        await page.goto('/demo?as=host');
      },
    },
  ],
  // Lobby to final result, as `phase` names them; the last one ends the match.
  phases: ['lobby', 'draw', 'final'],
  start: async (pages) => {
    await pages['host']?.getByTestId('start-demo').click();
  },
  phase: async (pages) => (await pages['host']?.getByTestId('phase').textContent()) ?? '',
  // Exactly what the game's sweep declares: intendedTextSizes, intendedTargets, intendedMotion,
  // overlaps. Left out, the game's own decided sizes are reported as findings.
  declared: {},
};

test('the demo match', async ({ browser, baseURL }) => {
  test.setTimeout(900_000);
  await playMatch(browser, script, { context: { baseURL: baseURL ?? '' } });
});
```

4. **`data-sk-motion`** on a part while it moves (a ball rolling, a drum turning, a reveal): sk-play
   takes a short frame sequence when it appears. A motion under half a second may be missed, and on
   a busy machine one of a few seconds.
5. **The nightly call**, a workflow of its own:

```yaml
name: Played match
on:
  schedule:
    - cron: '7 1 * * *' # its own minute, apart from the other games
  workflow_dispatch:
permissions:
  contents: read
jobs:
  play:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/play.yml@v0.66.11
    # with:
    #   start: docker compose up -d db
    #   env: |
    #     SBR_REGISTRY=mirror.gcr.io/
```

The trailing slash in the example is for a game that writes the value straight in front of an image name
(`${SBR_REGISTRY}node:…`, Bingo); a game that writes the slash itself sets `mirror.gcr.io`.

`env` (since v0.64.6) gives the job the game's own variables, one `name=value` a line, for every step
from the install on. A value is one line and is no secret (the input stands in the run's page). Names
starting `SK_PLAY_`, `GITHUB_` or `RUNNER_`, and `PLAY` and `START`, are the workflow's and are
refused with a warning.

**What a run does.** The probe (the sweep's, without its wait for motion) runs before the start, at
every change of phase and every 5 seconds. A finding taken while something moved (the game marks a
moving part `data-sk-motion`, or an animation that ends was running) is of a class of its own, "while
moving" (since v0.64.0), until it is seen at rest. Its
checks run in slices with the page free between them, inside a check that goes through many elements
too (since v0.63.0), so a pass does not stall the match it measures. It scrolls no list (since
v0.63.0), so every picture is the page as the player sees it. A page or box scrollbar is noted. A finding is kept once per role, window, kind and place, with its match
time and a full-size picture. Pictures are taken at every change of phase and at the end of each
phase (the last one before the change, at most about a second earlier). The page lists the findings
first, then the pictures by phase, role and window, and says what the probe cost: the longest
unbroken slice of a pass (and over 50 ms in which check) and a whole pass. The findings at rest stand in a
list of their own, those while moving in a second one. It and `summary.md` and `findings.json` are in `SK_PLAY_OUT`, else
the game's own folder ("Ports and folders of a game" below); a new run deletes
the previous one's pictures, and only a folder sk-play made or an empty one is touched.
A game's own lines for `summary.md`, such as the night's random seed, go in the option `summaryLines` (since
v0.65.1), not appended afterwards: a run with a new finding throws, and they are in the file all the same.

```ts
await playMatch(browser, script, { summaryLines: () => [`Random seed: ${seed}`] });
```

**The comparison** (since v0.63.0). The run's folder keeps each branch's last findings in `history/`. At
the end of a run sk-play prints, and writes to `compare.md` (with `previous-findings.json` beside it),
a NEW / GONE / STAYED table, each finding with its phase, role, window and match time, and the counts
by kind (text size, overlap, cut, sign, other). The findings while moving have a second such table
(since v0.64.0): they are neither dropped nor counted as findings at rest, and the owner decides on
each NEW one (K181). Every finding while moving and every NEW one links its picture (`compare/`). With
a NEW finding of either class `playMatch` then throws, so the game's test fails; the reports are
written before that. Two findings are the same where the screen they name (or the phase), the role,
the window, the kind and the element are the same: names and numbers are not compared, so a part that
moved a few px STAYED, and in a list the place is the row's number, not the name a test id carries
(since v0.64.0). Only what both runs watched is compared. A play script's spec that goes on after a failed match keeps the error's message.

**The windows** (`PLAY_DAY`, `PLAY_NIGHT`):

| Set                         | Windows                                                                                                                                         | Where                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| day (`pnpm play`)           | 1280x630 and 1279x663 at 150 %, 390x844                                                                                                         | locally, after a change that alters a screen |
| night (`SK_PLAY_SET=night`) | the day's; 1024x600 at 150 %, 1366x768, 1920x1080, 1920x950, 360x800, 320x568; a 24 px and a 32 px font at the owner's two windows (13 windows) | GitHub, in four parts, each its own match    |

**What it costs on GitHub** (read 2026-12-12). The kit's and the games' repositories are **public**:
standard runners are free and unlimited there (4 vCPU, 16 GB), so every game plays nightly. The
pictures are artifacts kept one day: the kit's own proof run (two roles, two windows) was a 39 s job with 1.4 MB.
A game's night is four such jobs, each the setup and one whole match: about 45 runner minutes with a match of ten
minutes (an estimate), some 1,400 a month. (In a private repository on the Free plan, 2,000 Linux minutes
and 500 MB a month, a nightly match of three games would not fit; then each game would take a night
of its own.) No paid setting is used or needed.

### Ports and folders of a game (since v0.63.1, K178)

Sessions on the owner's machine must not collide: two runs on one port measure each other's server,
two runs in one folder delete each other's pictures. A game therefore has its **own fixed preview
port and folder**, and there is no shared default:

```json
"seasonalKit": { "game": "bingo", "port": 5392, "folder": "SeasonalPlay/bingo" }
```

- The port is the **game server under test** (sk-play, sk-compare). `sk-preview` is a second server
  in front of a game, so it does not read this entry: it takes a port of its own by `--port`, never
  the same one (since v0.63.2; OPERATIONS "The local website-mode preview").
- It stands in the game's `package.json`. `folder` is relative to the home folder (Windows) or the
  temp folder, or absolute. sk-play writes there; sk-compare into `<folder>-compare`.
- The game's own Playwright config starts its server on that port; a play spec that opens another
  port is refused. A second session of the same game gets a clone with its own entry.
- Its Vite config has `buildStamp('<game>')` (from `@seasonal/kit/vite`): the server's **build
  badge**, game and commit, in the page's head. Before anything is measured sk-play and sk-compare
  read it and stop where it is not the game and commit under test (only the old state of a first
  adoption may lack it). A server that is no Vite server writes the same tag:
  `<meta name="sk-build" content='{"game":"bingo","commit":"<12 hex>"}'>`.
  Since v0.64.0 `buildStamp` marks a working tree with uncommitted changes (`<12 hex>-dirty`); the
  run says so and goes on, since the commit is the one under test.

### Check tiers (since v0.56.0, K150)

The single source the games and the website follow for what runs where (owner decisions of
2026-11-23, 2026-11-26 and 2026-12-06; the website runs the same since 2026-12-06,
`seasonal-entertainment` `e6792a1`). A game copies the four tiers into its `CLAUDE.md` and wires its
`ci.yml` as below; the sections after this one give the detail of the first two tiers.

1. **Every change, locally:** lint and format check of the touched files; typecheck; the fast tests
   of the touched packages with a quiet reporter (dot); a browser spec only when the change touches
   what that spec checks (a UI text, test id, route, event wording), that one spec in one browser.
   The dependency audit (`pnpm audit --audit-level high`, K132) before a task's first push and after
   a red security job. A change that can alter a screen is also proven by the played demo match
   above (K171). **Never a full local run** (`verify`, the whole browser suite, the showcase,
   full coverage), unless a GitHub run is red and its log cannot explain why.
2. **On GitHub, per pull request:** the full `verify`; the browser specs of what changed only (the
   kit's own showcase stays on every pull request, K113); the container image build and scan only
   when a Dockerfile, a compose file or a lockfile changed. A **docs-only change** (Markdown at the
   root, `docs/**`, `reports/**`, `.github/**/*.md`; never Markdown the app reads at runtime, and in
   the kit never a template or a doc a test reads) runs only a docs job with the format check of the
   changed files and gitleaks; the other jobs report as skipped, which satisfies a required check.
   The change detection **fails closed**: no base, a base it cannot fetch or a failed diff runs
   every job. CodeQL runs as today. Both rules come from one reusable workflow,
   `.github/workflows/changes.yml` (outputs `docs_only`, `image`, `files`; inputs `docs`,
   `not-docs`, `image`, `base`), which the kit's own `ci.yml` uses.
3. **Nightly:** the whole browser suite (K106), the image build and scan, knip
   (`docs/templates/knip.yml`, report only, K151), the static analysis of `docs/templates/static.yml` (zizmor, actionlint, jscpd, Semgrep's default rules and dependency-cruiser with the game's `.dependency-cruiser.cjs`, each pinned, report only, never on a pull request, since v0.58.0, K165) and the tools that come later (mutation testing: Stryker was not run under 30 minutes on the kit, so it is not in the workflow, BACKLOG 142).
4. **Before any production release:** everything, including the sweep (in parts, K145; the last
   night's run of the release commit, since the full sweep runs only at night, K171), the
   before/after images for the owner (`sk-compare`, K140) and ZAP (`scan.yml`).

**Sabotage proofs** (break the behaviour once, see the test go red, restore) only for the tests that
guard sign-in and sessions, 2FA and recovery, roles and rights, encryption, CSRF, Origin and proxy
trust, deletion and personal data. Everywhere else a new test needs none; nightly mutation testing
is to cover the rest (planned for the next release).

**Reports are short:** the commits, the CI run and its result, what was checked locally, the open
questions. A per-file line table only for files that grew by more than 30 lines or crossed 300.

**A game's `ci.yml`** calls the detection first and gates its jobs on it:

```yaml
jobs:
  changes:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/changes.yml@v0.66.11
    # with: not-docs: '^docs/rules/.*$'  # Markdown under docs/ that the app or a test reads
  verify: # and every other full job
    needs: changes
    if: ${{ !cancelled() && needs.changes.outputs.docs_only != 'true' }}
  docs: # links, plus on a docs-only change the changed files' format check
    needs: changes
    if: ${{ !cancelled() }}
    # step: if docs_only == 'true', prettier --check on needs.changes.outputs.files
  gitleaks: # every change, no needs
  image: # build and scan (the kit's scan.yml), only when the image's files changed
    needs: changes
    if: ${{ !cancelled() && needs.changes.outputs.image != 'false' }}
```

### The check sheet (K156)

Owner decision of 2026-12-09, for every Seasonal game and the kit: **every repository keeps
`docs/HOW-TO-CHECK.md`**, because a run spent much of its time working out again how to run its checks
(preview, sign-in as host or player, test rounds, one spec, the sweep, `sk-compare`, screenshots, waiting
for CI) and met doc references to files that did not exist.

- The sheet of a game has the played demo match (K171): the command, the button that starts the
  match for the owner, the windows and roles, and where the last run's pictures are. It says that each
  run is compared with the previous one of the same branch (K175): where `compare.md` is, that a NEW
  finding fails the run and is traced to its commit and line and reworked, and that the owner tests
  only a state with no NEW finding and no known fault at the owner's windows.
- The sheet holds the exact, copyable command for every check and helper the repository uses, one per
  line, no chaining, each with when to use it, what it touches (database, port), its rough duration,
  where its output goes and how to read a failure.
- A session reads the sheet before the first check of every task.
- Whenever a check had to be searched, guessed or retried, the way that worked is written into the sheet
  in the same commit.
- A run that searches for something the sheet already answers shows a defect of the sheet, and the
  sheet is fixed.
- Every doc reference in `CLAUDE.md` points to a file that exists, and `CLAUDE.md` links the sheet.

The kit's own sheet is [HOW-TO-CHECK.md](HOW-TO-CHECK.md).

### A small task (K82)

| Rule                                                                                                                                                                                                                                                                                                                                                                                                | Enforced by |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Locally, before each push, run the fast tests of the files you changed, quiet (the kit: `pnpm exec vitest run <files> --reporter=dot`); when the change touches what a browser spec checks, also that one spec file in one browser (about a minute), never the whole browser suite. A browser failure found only on GitHub costs a push, a wait and reading the run's log, again for every attempt. | review      |
| The full checks run on GitHub through the draft PR, which exists from the branch's first push.                                                                                                                                                                                                                                                                                                      | `ci.yml`    |
| A session does not wait for CI between the pieces of a chain; it looks at the latest run once at the end of the chain and before every merge, and fixes a red run on the same branch.                                                                                                                                                                                                               | review      |

### A big move (K110)

A kit adoption, a migration, or a task of many known changes. Its task block says this order in one
line.

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Enforced by |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1. Build all changes first. Between them run only the typecheck, the lint of the touched files and the unit tests of the touched package. Then one round of the real checks, each once: the browser specs that cover the changes, the sweep, a rehearsal where ops changed, the draft PR's CI. A fault is fixed and only what the fix can have changed is checked again.                                                                                                                                                                                                                      | review      |
| 2. The full sweep runs at night only (K171), never between the pieces. It runs in a workflow of its own ([templates/sweep.yml](templates/sweep.yml), K130): nightly on `master`, never in a push's or a pull request's run (started by hand only for the re-check below). What it finds is fixed together, and only this is checked again: for a colour change, the contrast check of the screens concerned; for a size or spacing change of a shared part (fit, base component, token, shared stylesheet), the screens that show it; for anything else, the one screen. No further full run. | review      |
| 3. No walks or measurements between the pieces. A walk of its own only for what the sweep cannot check, named with its reason.                                                                                                                                                                                                                                                                                                                                                                                                                                                                | review      |
| 4. The report says how many full runs there were and why. An exemption names its reason: a kit part (`file:line` in the kit) or an owner decision (its number). Anything else is fixed.                                                                                                                                                                                                                                                                                                                                                                                                       | review      |
| 5. Line counts (before and after per file, removed, moved out, noticed but left) come once, at the hand-over, for the whole branch against `master`.                                                                                                                                                                                                                                                                                                                                                                                                                                          | review      |
| 6. One written report: the night sheet or the branch's report file holds the fixes, exemptions, decisions and kit findings once. The final message gives only the pushed commits, the CI result, the open questions with a proposal, new kit findings and the report's path.                                                                                                                                                                                                                                                                                                                  | review      |
| 7. A rehearsal covers only what the change can have altered: first list what changed in those paths (the CHANGELOG and the diff, `file:line`), then rehearse those. Nothing changed there: no rehearsal.                                                                                                                                                                                                                                                                                                                                                                                      | review      |
| 8. **A kit adoption makes before/after images and deletes them after the merge** (K140, owner decision of 2026-12-03, every game): `sk-compare` shows what changed visibly, old kit against new, before the game's release goes to the server; the owner looks; after the merge `sk-compare --clean <game>`. An adoption is not done until its report says "comparison folder deleted" (or what is left); `sk-compare --clean <game>` exits 0.                                                                                                                                                |

### Before/after images of a kit adoption (K140)

Owner decision of 2026-12-03, for every game. The sweep checks that things fit; this shows what changed.

**What it makes.** For each screen the game's sweep declares, at 1920x950, 390x844 and, since v0.60.2, the owner's two windows 1280x630 and 1279x663 at a device pixel ratio of 1.5, at a 16 px root font, in light: one picture on the game's current `master` (the old kit) and one on the adoption branch (the new kit). Each pair is compared pixel by pixel; the owner gets only the screens that changed visibly, one image each, old on the left and new on the right, the changed area outlined, and a short `index.md` that lists changed, unchanged and not comparable screens. A pixel differs where a colour channel is more than 48 (of 255) away, and a screen is changed from 16 differing pixels: the faint fringe anti-aliasing leaves on a glyph's edge is below both (`PIXEL_DELTA`, `MIN_PIXELS` in `src/testing/compareImages.ts`; the tool's numbers, nothing the owner sets). A screen that changes by itself (a clock, a timer, a random value the stand-in does not pin) is "not comparable", with that reason, never "changed": each screen is taken twice a moment apart and the two must agree.

**Where it goes.** `<the game's folder>-compare\<game>\<kit-version>\` (the game's folder of "Ports and folders of a game", since v0.63.1; before, one shared `SeasonalCompare`): outside every repository, never committed, never a CI artifact. A new comparison first deletes the previous one of the same game, so at most one exists per game; it deletes only what the tool made, the version folders that carry a `.sk-compare` marker (one line, version and date), never a file of the game's own in that folder (since v0.58.0, SC-N43), and the game folder and the root only when they are then empty. `--clean` deletes the whole game folder, being explicit. `--root <folder>` or the variable `SK_COMPARE_ROOT` (the option wins) names another root. The tool writes only there and in its temporary clone (`<temp>/SeasonalCompareClone/<game>`).

**The game declares one thing:** a browser test (its capture command) that takes the screens its sweep already lists and calls the kit:

```ts
import { captureScreens } from '@seasonal/kit/testing';

test('capture for sk-compare', async ({ page }) => {
  await captureScreens(page, SWEEP_SCREENS, { out: process.env.SK_COMPARE_OUT ?? '' });
});
```

It runs on the game's stand-in and its test database like its other browser tests (K125, K127); the tool opens no database and stops only the processes it started.

**What the pictures must show: the kit's effect, not random data (v0.52.1).**

- **Fixed test data.** A game's capture test uses fixed data, the same in both runs: fixed names, ids, dates and counts (the stand-in's states pin them). A difference that is only data (a name, a number, a date that differs between the two runs) is a **game finding**: the game's capture data is not fixed, and it is fixed there, not excused here. The index shows the size of the changed area (`area WxH`) for each changed screen, so a small data-only patch is told from a layout change.
- **Time stands still.** `captureScreens` fixes the page's clock (Playwright's `page.clock.setFixedTime`) at `2026-01-15T12:00:00.000Z` (`COMPARE_INSTANT`) before each screen opens: `Date.now()` and `new Date()` give that instant in both runs, so a clock or a "5 min ago" built on them reads the same. A timer that counts its own ticks still runs: mark it.
- **`data-sk-volatile`.** An element with this attribute (a counter such as "running for 2 min", a value no fixed data can pin) is painted over with one flat colour in every picture, the same in both runs, so it never makes a screen changed. Put it on the smallest element that holds the value. The mask covers the element's box: a value whose text is wider in one run than in the other (a random number) paints a wider mask and shows as a small changed area, so give the element a width of its own (`display: inline-block; min-width: …`) where the text varies.
- **Several games in one repository.** Call `captureScreens` once for each game into the **same** folder (`SK_COMPARE_OUT`) with **unique screen names** (prefix them with the game): each call adds to `captures.json`; a name given twice, in one call or across calls, is an error naming it. One call with all the screens works as well.

**The first adoption, nothing of the compare set-up in the base (no capture test, no `compare` script, no `node_modules`).** `sk-compare` does these by itself (v0.53.0); nothing needs a scratch script:

- **The base is installed.** The clone has no `node_modules`: before `--build`, `sk-compare` installs it with the clone's own package manager from its lockfile, frozen, **without install scripts** (`pnpm install --frozen-lockfile --ignore-scripts`, `npm ci --ignore-scripts`, `yarn install --frozen-lockfile --ignore-scripts`; no lockfile, no install). A build that needs an install script says so with `--install "<command>"`, which replaces the automatic one (`--install ""` installs nothing). `--build` is then only the build (`pnpm build`), not `pnpm install && pnpm build`.
- **The run command may not exist on the base.** `--run "pnpm compare"` where the base has no `compare` script (and the working tree has): the base runs the working tree's script body, with the arguments after its name, with the clone's `node_modules/.bin` on the `PATH`, and says so. A script the base has, and any other command, run as they are.
- **The capture test and config are copied.** `--capture <files>` (comma separated) copies those files from the working tree into the temporary base clone, at the same paths. Default: the spec file the (resolved) run command names **and the Playwright config it uses** (`--config`/`-c`, else the nearest `playwright.config.*` from the spec up to the repository's root). Anything else the spec imports (a helper, a fixture folder) is named with `--capture`, e.g. `--capture e2e/capture.spec.ts,e2e/helpers`.
- **The base takes `captureScreens` from the adoption's kit.** After the base's own build, the new kit's `dist` is copied beside the old as `dist-compare`, and the old `@seasonal/kit/testing` entry re-exports it; the base's pages, CSS and server stay the old kit's, which is what is compared. The kit in the base is never written through a link: a kit outside the clone is refused.

**The limit:** the base must still build and serve the same screens as the capture test opens; a screen the base cannot open is "not comparable", with the reason. A run command that names no spec file (itself or in its package script's body) and comes without `--capture` is **refused before anything is cloned**, naming both ways out (since v0.58.0, Seasonal Cases SC-N42: a filter by name such as `--project=screens compare` copied nothing into the base, whose run then walked the whole project for 45 minutes and ended "old has no captures.json"). A game whose base has a capture of its own passes `--capture`.

**A screen that advances on time (since v0.60.6).** The capture holds the page's clock at one instant, so a screen whose end depends on time (Cases' ceremony, which ends some seconds after it starts) never reaches it. Give that screen `advanceClockMs`: after `open` the fixed clock is set that many ms later, the same in both runs, then the pictures are taken. Example: `{ name: "Ceremony end", advanceClockMs: 6000, open: openCeremony }` shows the ceremony as it stands 6 s after it began. The sweep ignores the field; without it the clock does not move.

**A screen's data is on it before the first picture.** After a screen opens, `captureScreens` waits until the page has no request in flight and has had none for half a second (at most 5 s, `idleMs`; an event stream is not counted), and then for the motion to end, and only then takes the two pictures. A screen's `open` must leave it showing its data: what the screen asks for after a longer time than that (a poll, a delay of its own) is not in the picture, and the screen is "not comparable" where its two pictures then differ. **The first compare after a game adds `data-sk-volatile`** shows that text once as a change (the base has no attribute, so it is the old text against a flat colour): that is expected, and the owner is told so.

**The adoption step, in this order:**

1. On the adoption branch, with the new kit installed: `pnpm exec sk-compare --game <game> --build "<the game's build>" --run "<its capture command>"` (`--base` is the old state, default `origin/master`; no git worktree: a plain temporary clone is made and deleted). It prints the folder and the count of changed screens.
2. Tell the owner the folder and the changed screens. **Do not release before the owner has looked.**
3. After the merge: `pnpm exec sk-compare --clean <game>`. It deletes the game's folder (and the `-compare` folder when that is then empty) and any clone, says each, and ends non-zero naming what it could not delete.
4. The adoption's report ends with the line **comparison folder deleted**, or what is left. Without that line the adoption is not done.

**The sweep, what to know and what a game declares** (K115, K116, K118, K122):

- **A game server's request limit is a trap of the sweep:** its many looks, one open each, pass
  the kit's `RateLimiter` (Mini Games: 120 requests per session and minute) on a fast runner, and
  later screens get 429 answers. The answer is the screen's `setup` hook, which runs before the
  screen is opened (a fresh sign-in, say), with `setupPerSize` before each window size's looks
  where one run does not carry them all. The limit is not loosened for tests.
- **A control under the open chat sheet** is not judged for `target-size` by `axeFinder` while the
  sheet lies over part of it; a screen with the sheet shut judges it.
- **axe looks again where a fade was running** (v0.47.0): a contrast finding on an element on
  which motion began during the run is judged once more when the screen is still, and only the
  second run is reported; a game needs no look with animations off for it.
- **A held clock** (`page.clock.pauseAt`) stops a script's motion, not the browser's: CSS
  animations and transitions run on and the kit's wait still waits them out (v0.40.0). Two more
  things it stops (v0.46.0): **a fit re-fits in an animation frame** (`watchFit`, `src/fit.ts`),
  which a held clock never gives, so a screen resized while the clock is held keeps its old fit:
  resume the clock before a resize, as Seasonal Cases does; and **an axe run under `pauseAt` may
  never return**, because axe uses timers of its own: release the clock for axe.
- **Motion that is meant is declared** (`intendedMotion` on the screen, or `settle`'s and
  `setTheme`'s last argument, with the decision's number; K122).
- **An overlap that is meant is declared to the sweep** (`intendedOverlaps` on the screen, with
  the decision's number; K118), not exempted by its text.
- **A page's own size logic hears the root font.** The sweep sets it on a page that is already
  open and then dispatches `sk-root-font` on `document` (`detail.fontSize` in px). Size logic of a
  game's own (anything computed in script from the font) listens for that event, or watches a box
  sized in `rem` with a `ResizeObserver` (the root element's own box need not change with the
  font), which also hears a reader's change that no script announces. The kit's fit needs
  neither.
- **A text size that follows its component** (a drawn ball's number) is declared once for the
  whole sweep (`intendedTextSizes`: the selector and the decision's number), not allowed screen by
  screen.
- **A target smaller than 44 px by design** (a card's cells) is declared the same way
  (`intendedTargets`); it still has to be 24 px or more (K33).
- **A control at a scroll edge is judged where it is whole** (v0.44.0). One only partly seen, at the
  edge of its scrolling box or of the window, is left out of the size rule in that look. One of
  which nothing is seen is judged as before. axe's own `target-size` is unchanged.
- **"More below" is the kit's** (v0.47.0, K135): a box of a game that scrolls and should say so is a
  `ScrollBox` with `@seasonal/kit/scroll-box.css`. The probe and the floors know that sign and do
  not count it as a cover; a game's own sticky `::before` or `::after` still is one. **Since v0.60.4 (K170) the sign
  has its own space**: while a box scrolls, its bottom border is the strip (as high as the words need, in the root
  font: `--sk-scroll-fade-height` is the small text plus one `--sk-space-1`, 1.375rem, 22 px at a 16 px root; 2.25rem
  up to v0.60.4), `.sk-scroll-box` is `box-sizing: border-box` (a `:where` rule a game may
  override), and the box's outer height never changes when the strip comes or goes. **Since v0.60.6 the variable is
  defined once, on `:root`** (it was set on the box, so a parent read 0px): a game reads `var(--sk-scroll-fade-height)`
  anywhere, a floor part or a parent of the box included, and never copies the formula. The words are the box's
  `::after`, out of flow (`position: fixed`, anchored to the box's bottom edge), clear on the page, in
  `--sk-color-text-muted` at the small size, 4.5:1 or more in both themes; nothing lies under them. "Scrolls" is
  decided with the strip released: content taller than the box's whole inside, strip included. `--sk-scroll-fade`
  and the fade are gone; a game that set it deletes the line. A game that gives a scroll box a `border-bottom`
  of its own or a fixed content-box height adapts (docs/ADOPTION.md). **The words need CSS anchor positioning**:
  Chrome 125, Firefox 147, Safari 26. Without it the strip stays and the words are not drawn; a screen reader is
  told by the box's description as before. The words show only while the box's bottom edge is visible: `watchMore`
  marks `data-sk-edge` (`cut` or `seen`) from one IntersectionObserver, and a box an ancestor clips shows no words.
  While the edge is cut (`data-sk-edge="cut"`) the words are absent, so a measurement of the strip reads the box's
  bottom border (`border-bottom-width`, or `--sk-scroll-fade-height`), never the words' box.
  The probe's `signOverlaps`, `signJumps` and `signWords` (0 each) check
  content under the strip, a box whose height depends on it, and words outside the strip or outside what shows of the box.
- **The game bar tells the page where it ends, and keeps one row** (since v0.65.0, `src/barFit.ts`): a game's
  sheet under the bar takes `calc(var(--sk-visible-height, 100dvh) - var(--sk-bar-bottom, 0px))` as its most
  height, never a number of its own. Where the bar's parts would stand on two rows, its buttons show their
  icons alone (their words still read out) if that makes one row; a game sets nothing.
- **A list keeps a least number of whole rows** (since v0.65.0, `src/leastRows.ts`): `<ScrollBox leastRows={2}>`,
  or `useLeastRows(2)` from `@seasonal/kit/react` on the panel that holds the list. The kit writes the part's `min-height`: what stands around the box, the first
  lines as they are (cards side by side are one line, a row of two text lines is as high as it is) and, where
  more follow, the strip; the fit keeps it as the list's floor. A game writes no floor of its own for a list.
  Since v0.66.2 the fit reads it anew at every scale it tries, a sticky row does not count, and at the floor a
  screen still over its box gets the first line only.
- **An area that ends with a scrolling list** (since v0.66.2, `css/scroll-box.css`): the area takes
  `sk-list-area`, the list `sk-scroll-box sk-list-rest`. The area fits, the list takes what is left, one row at
  the least, and scrolls with "More below". A game measures nothing for it.
- **A table is never wider than its list box** (since v0.66.2): the fit takes a smaller scale where it is, and at
  the floor the screen scrolls. A game gives a table's names their least width (K177) and lets the fit answer.
- **As many items as fit whole, and the rest counted** (since v0.65.0, `src/wholeItems.ts`): for a box of
  fixed height that must never cut an item, `ref={useWholeItems({ lines: 2 })}` from `@seasonal/kit/react`, the
  items as its children and one child `<li data-sk-more-line="and {n} more" />`, rendered empty (or an `li` that
  holds a button of the game's carrying the attribute, since v0.66.2). The limit is the
  box's height, `lines` rows, or both; `fromEnd: true` keeps the last items (put the count line first);
  `data-sk-own` keeps the viewer's item in sight. Where the game knows of more than it renders (a server that
  names only some), the box carries `data-sk-more-rest="4"`: they count into `{n}`, and the line shows even
  where every item fits (since v0.65.2). A game writes no counter of its own.
- **A game's own drawing takes its box from the kit** (since v0.66.0, `src/drawingBox.ts`, K197): where a game
  plans a stage, a ring of seats or a board from the room it has, `const { ref, box } = useDrawingBox({ least })`
  from `@seasonal/kit/react`, `ref` on the element the drawing fills. `box` is its `width` and `height` inside the
  border, the screen's scale `fit`, the `least` height at that scale and `inSight`, the height seen at once (the
  docked screen's content box, else the window; since v0.66.1); it is null until measured and is new on each
  change, rendered before the next paint. The game writes no size observer and reads no `--fit` for it.
  - The element's size is contained (`data-sk-draw`, `css/fit.css`): **what is drawn in it gives it no size.** It
    takes what its flex column leaves, or the place the game's own CSS gives it. Its width must come from around
    it (a stretched column, not an `auto` grid column).
  - `least` is the height at a scale of 1, a number or a function of the width; the kit scales it with `--fit`
    and the fit counts it. A game whose height is for the current scale divides by `box.fit`. A least that reads
    what the game shows is wrapped in `useCallback`. A least that follows the fit's answer is heard three times
    at most in a row, as the fit's own echo.
  - What reaches past the box shows; a game that wants it cut says `overflow: clip`. No scrollbar room is kept
    for it: a game whose least follows the width reserves that where its scrollbar takes any.
  - A part that takes its height from its content is no drawing box (a row of figures, a list).
- **Does a part fit pinned?** (since v0.66.4, `src/pinFit.ts`, K200): `const { ref, pin } = usePinFit({ share })`
  from `@seasonal/kit/react`, `ref` on the part (a plaque row, an own row). `pin` is null until measured, then
  `{ pinned, height, room }`: `pinned` is true when the part's height is at most `share` (default 0.5) of the
  docked screen's room in sight (`room`, as `inSight` above). It is new only when `pinned`, `height` or `room`
  changes, rendered before the next paint, and the fit tells it after each of its own refits: no observer, loop or
  long task in the game. A part with no height says nothing.
- **Asking for a refit** (since v0.66.4): the fit refits by itself on a size change and on a change of the
  document's style sheets (a `<style>` or `<link>` added, removed or rewritten, a `media`, `disabled` or `href`
  change). A rule changed by a script in another way, or a class a game's code toggles, is not seen: the game
  says `document.dispatchEvent(new Event('sk-refit'))` once, which costs
  one refit and nothing in normal play.
- **The fold stands below a part's whole foot** (since v0.66.4, `src/foldHeadings.ts`): the strip "More below" marks
  where a docked screen's box ends. A panel that ends at the fold and draws its own foot (a border, a background,
  a shadow) shows that foot whole: the kit takes up to three quarters of the page's and the panel's own top
  padding to lift it (outermost first), and puts it back when the strip goes. A foot with more under it than the
  paddings hold is left, not cut.
- **The page around a docked screen is the kit's** (since v0.65.0, `css/dock.css`): a game marks the box that
  holds its header and its docked screen `sk-docked-page` (its `#root`, or its shell) and writes no height of
  its own: the box is the visible height, the header keeps its own, the docked screen takes the rest however
  deep it lies, and the screen's content keeps its height while its area scrolls. The docked screen's least
  height stays the kit's (no `min-height` on `.sk-docked`). A game's own rules win over these.
- **The viewer's own row is pinned while out of sight** (since v0.65.0, `src/ownPin.ts`, BACKLOG 157): the row
  takes `data-sk-own`, and the game renders a copy of it in the box, `data-sk-own-pin="top"` above the rows or
  `"bottom"` below them, at any depth (a table's copy is a `tr`; since v0.66.2, and it stands below a pinned head) (a list that scrolls is the box itself: `<ScrollBox as="ol">`, since v0.65.2).
  The kit holds the copy's `position`, `top`, `bottom`, `z-index`
  and `background-color` (the page's, opaque, so no row reads through; the card's wash and a game's own
  tint go on as a `background-image`). A `ScrollBox` does the rest; a game's own box takes `ref={useOwnPin()}`
  and the class `sk-scroll-box`. The copy shows only while the row would not show whole, never both, and
  whole rows count it as a pin. A game writes no rule of its own for it, with one exception: **a shadow of its own
  on the viewer's row** (Bingo's accent bar, `inset 3px 0 0 var(--sk-color-accent)`). The kit's `box-shadow` on the
  copy is `!important`, as it holds the copy's edge cover, so the game's `box-shadow` does not reach the copy. Its
  place is the custom property `--sk-own-pin-shadow` (since v0.66.6, K202), a valid `box-shadow` list set on the row
  itself next to its own `box-shadow`: `.rank-row.is-own { box-shadow: inset 3px 0 0 var(--sk-color-accent);
--sk-own-pin-shadow: inset 3px 0 0 var(--sk-color-accent); }`. The copy then shows the game's shadows in front of
  the kit's cover. Not set, the copy has the cover alone.
- **The fold keeps a heading with its row only where that leaves no wide blank band** (since v0.65.0, `src/foldHeadings.ts`): on the docked screen, where
  the screen's foot would fall between a part's heading and the end of its first row (`li`, `tbody tr`,
  `[role=row]`, `[data-sk-row]`, else the element after the heading), the "More below" strip reaches up to where
  the part starts, and a scroll shows it, but only where the foot cuts the heading itself and the band that leaves
  is no more than half the screen (the limit of the whole-rows cut, `bandFits`, v0.66.10, owner decision of
  2026-12-22). A heading the foot shows whole stays where it stands and its first row may stand partly under the
  strip: no blank band above "More below". A part whose bottom border or padding alone
  the fold would cut is moved up out of it, by at most half of the top paddings around it (since v0.65.1).
- **A frame in the open phone chat sheet** keeps one message line and a field, 4.25rem (since v0.65.1): the
  kit cannot see into the website's chat. A part more than half the screen high is scrolled through. A game
  marks nothing; a part is what a heading opens.
- **A list box shows whole rows only** (v0.62.0, K173): a box whose content is a list, a table, a grid of cards
  or groups of them takes `<ScrollBox wholeRows>`, or `useWholeRows(ref)` from `@seasonal/kit/react` beside
  `useScrollHint` on a game's own scroll box. A page or a column that scrolls as a whole does not. Above the
  strip only whole rows show where a screen is newly shown or laid out without a user scroll (a cut top row
  moves to the nearest row start). A list moves only by the user (v0.66.8, K204): after a wheel, a drag, a touch,
  a key or the scrollbar the kit writes no scroll position, cut or hidden row (the strip wheel and a swipe that starts on the strip are the user's own and move the box as the browser would), and a row may stand half under
  "More below". A cut is a band under the last whole row that is smaller than the row it hides and no more than half the view, else the box is not cut and only its strip is under the rows (v0.66.9). Nothing stands blank (since v0.65.0): where the next row misses by no more than a cut would
  free, the parts around give that much, the gaps first (the box's parent and the list, each at most halved),
  then the paddings of the box's neighbours, then of the frames around it up to the first that scrolls; where they cannot, the box is that much lower than the layout made it
  (`--sk-scroll-cut`, beside `--sk-scroll-fade-height`; a game never copies or overrides it), and what
  follows moves up. **A row keeps its own height** (v0.66.11, owner decision of 2026-12-22): the kit never stretches
  rows to fill the room under the last whole one (until v0.66.10 the shown rows took it, each the same share: Bingo's
  "My matches" rows of 24 px stood 67 px high); spare room stays below the rows or goes to what follows. **Above a
  pinned row the band is always cut** (v0.66.11): where an own row is pinned at the foot, a row left standing half
  over the pin is cut through its text, so the band under the last whole row is cut within the half of the view, the
  rule "smaller than the row it hides" being for a row that stands partly under the strip. Where the box ends its panel, so nothing would move, it keeps its height and the strip takes
  the cut: "More below" stands at the panel's foot (since v0.66.2). A row is an `li`, a `tr`, a `[role=row]` or a
  `[data-sk-row]`, and any other block without blocks inside (a title, a button): a game marks a card that is
  none of the first three `data-sk-row`, and a group or divider row `data-sk-row="head"`, so it is never the
  last thing shown. Headings and a table head's row count so by themselves; `position: sticky` heads and rows
  are pins and are not rows. Where a heading would stand over a card too high to follow it, the box rests a step
  further, on the card. Stop point: where not one whole row fits, nothing is cut. A box with sticky rows is
  taken out of the browser's scroll anchoring (`overflow-anchor: none`), so a head that grows with the scroll
  position (a pinned own row) cannot set it jumping; new rows above the reader's place move the list there (accepted
  2026-12-13, K174; the owner decides what comes of it, BACKLOG 168).
- **A scrollbar shows only when it is needed** (v0.53.0, K141): in `.sk-scroll-box`, the result's reveal
  box (`.sk-result-reveal`) and its placings box (`.sk-result-places`; these two are CSS boxes of
  `ResultFrame`, not ScrollBoxes) the scrollbar is thin and transparent until the pointer is over the
  box, it has keyboard focus inside or it is being scrolled (`data-sk-scrolling`, set for 700 ms
  after each scroll by the scroll listeners of `useScrollHint` and `useScrollTabStop`); on a touch
  device nothing changes. It comes with `@seasonal/kit/scroll-box.css` and `frames.css`, no new
  import. A game's own scrolling box that wants it gives the same two properties on its own
  selector (`scrollbar-color` in both states) and takes `useScrollTabStop` for the mark.
  "More below" stays the sign that a box goes on.
- **An owner's floor of visible items is declared to the sweep** (`floors` on the screen: the
  selector, the least number, the sizes and the decision's number; `first: true` where the
  decision means the list's first items). A walk without it does not see a list that shrank. A part
  that takes no pointer (`pointer-events: none`) counts as covering since v0.41.0.

### A game with phases in real time (since v0.48.0)

A game whose rounds run on clocks (a countdown, a round, a hold, a pause) must not wait for those
clocks in every browser spec. Mini Games' serial browser jobs took 12.9 and 12.7 minutes, most of
it waiting for phases to end. **Its specs run with shortened test settings, and one spec plays the
real timings end to end.** That one spec stays (it is what proves the real values and their order
work together); it runs in the nightly suite or a job of its own, never as a step every other
spec waits behind.

**What a phased game shortens** (each is a setting the server reads at start, never a header or
query a player could send, and refused when the server runs in production):

| Setting              | What a spec waits for without it                             |
| -------------------- | ------------------------------------------------------------ |
| countdown            | the seconds before a round starts (3, 2, 1, go)              |
| round length         | the play phase, until the clock ends it by itself            |
| hold                 | a result or a reveal kept on screen before the game moves on |
| pause between rounds | the wait in the lobby or the break before the next round     |

**Shorten the round length first** (since v0.49.1): it is the longest of the four and the one a
spec cannot play through any faster, so it pays most; then the countdown, the hold and the
pause. Mini Games' measurement is the why: nine Mind Games journeys took 11.9 minutes in real
time; shortening the settings brought journeys 43 and 44 from 52 seconds and 2.2 minutes to 38
seconds and 1.4 minutes. Where only the hold shrank, the gain was seconds, so a game that shortens
the hold alone has changed little.

A join window, a reconnect grace or any other timer that decides when a state changes is one more
of them: shorten it the same way.

**How to pick the lowest value that still tests the rule:**

1. Name the rule each spec checks in that phase (the countdown shows numbers falling and then the
   round starts; the round ends by itself; the result stays until the hold is over; the pause is
   shown). The value must let the spec see exactly that.
2. Measure what the spec does inside the phase (a click, a message to the server and back, one
   animation) on the slowest runner, such as CI. The lowest value is that time with a margin of
   three, and never less than what the rule needs to be seen: a countdown needs two ticks for
   "falling", a hold needs to outlast one assertion.
3. Keep the order and the ratios the rules use: a hold stays shorter than the round it sits in,
   and a rule such as "a late join is allowed in the first third of the round" keeps its third.
4. A spec that fails only because a phase ended early is a value too low: raise that one setting.
   Retries and sleeps are not the fix (a flaky test is fixed at its cause, the first time).
5. What is about the time itself (the last second, the edge of a window, a clock that is held)
   is tested on the real value in the one real-time spec, or on a held clock without waiting
   ("A held clock" above), not by lowering a setting until the edge is lost.

### Where a check may look and write (K125)

| Rule                                                                                                                                                                                                     | Why                                                                                                                                                  | Enforced by |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| A change that matters only on a server (a database health check over TCP, say) is made with the game's way to the server and rehearsed there with a fresh install, not as a change of its own before it. | Where it matters is the only place it can be seen to work; a change made apart is checked by nothing and found wrong during the move to the server.  | review      |
| Browser tests, sweeps and measurements never write the owner's development database: they use their own database or schema, created fresh and thrown away.                                               | The owner looks at the game in that database; test accounts and matches left there cannot be told from the owner's own, and some tables only append. | review      |
| Browser journeys use fixed seeds and handle every outcome chance can give. A test that fails on a lucky outcome is a test defect, not a flaky run to repeat.                                             | A run repeated until it passes hides the defect and costs a run each time; the same seed shows the same screen to whoever reads the failure.         | review      |
| A website-mode part is looked at in the local preview before a merge (OPERATIONS.md "The local website-mode preview"); the real shared call only on the website.                                         | The back link, the step badges, the header and the call's slot appear in website mode only, and the preview's call is a stand-in.                    | review      |

### A screen meant to fit (K127)

Owner decisions of 2026-11-28, for every game (K127, K128).

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Why                                                                                                                                                                                                            | Enforced by                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| A screen meant to fit (a round, the screens between rounds, a result, a lobby with a few entries) shows no page scroll at any desktop size, and its panels show their content whole.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | A player who must scroll during a round misses what changes, and a cut panel hides a result.                                                                                                                   | the game's browser tests at 1024x600 and 1920x950; review                                  |
| A list longer than the window scrolls inside its box, and the box keeps a floor of items in sight (the sweep's `floors`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | An unbounded list pushes the rest of the screen away; a box without a floor shrinks to nothing.                                                                                                                | the sweep's `floors`; review                                                               |
| **A result shows at least its first 3 placings wholly, without scrolling** (K138, owner decision of 2026-12-03, every game): at every sweep size, with and without the docked chat, at 16 px and 32 px. The kit's frame holds a header and three rows for the placings and lets the reveal give up height first, down to its 4 rem; where even that does not fit, the rows are kept and the result scrolls at that size only. A game may ask for more in its own sweep floors, never fewer. The rows count as they really are, however many lines a row has (the frame measures them, `placingRows` names them), and the result as a whole scrolls only where head, the reveal's 4 rem and those three rows do not fit the screen (in the docked screen, the part above the chat): the sweep checks that by measuring, with no list of sizes (amended 2026-12-03).                                                                                                                                                                                                     | A result whose top places hide below a reveal or a chat strip shows a header and no winner (Mini Games, v0.49.2).                                                                                              | `floors` with `first: true` and `least: 3` on the placings' rows, at all sizes, both fonts |
| Where layout alone cannot fit, use the kit's fit (`useFitScale`, `fit.css`, scale floor 0.6), never fixed sizes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Fixed sizes fit one window; the fit follows every window and keeps the readable floors.                                                                                                                        | review                                                                                     |
| **No game-own rule for a particular window size or text size** (K155, owner decision of 2026-12-08). A game scales with the window and the root font through the kit's fit, tokens and frames; it writes no media query, container query, window measure, breakpoint or fixed px of its own for a width, height or text size. What holds are the kit's shared switch points, the same for every game — the phone layout under 56.25 rem wide or in portrait and its steps (40, 37.5, 25 and 22.5 rem), the low strip under 47.5 rem high and the phone's open chat at 40 rem high, "Signed in as" from 100 rem, the result's two columns from 56.25 rem: measured in root-font steps, so 900 px at a 16 px root font is 56.25 rem and a larger root font flips them at a larger window (K167; the marks on `<html>`, "The view's marks" below) — and the two choices the kit offers a game: `foldBelow` (K40) and `--sk-dock-low-height`, any value from 100 to 190 px (K142). A new shared switch point is an owner decision made in the kit, never a rule in a game. | Game-own size rules fit one window and were rebuilt again and again; one scaling rule fits every window.                                                                                                       | review; the sweep's `edges` (K129)                                                         |
| The sweep looks at the edges, not at every real window: its five window sizes (K128) and one size just below each width or height where the layout switches — the kit's switch points, since a game adds none (K155) — the tighter side (`edges`, K129).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Between two edges a layout only stretches, and just above a switch it has the room it asks for: more sizes cost time and find the same (Mini Games, 9 switches: 17 extra sizes with two a switch, 9 with one). | `SWEEP_SIZES`; the game's `edges`; review                                                  |
| A re-check after a fix runs only what the fix can change. Size or spacing: the probe and the floors at the sizes where the finding appeared, plus 1920x950, 1024x600, 320x568 and the 32 px font, without axe (`sizes`, `themes: ['light']`, `checks: ['probe', 'floors']`); where the fix can change a floor, the floor's own size is added, since a narrowed walk leaves a floor of other sizes out and only says so. A colour: contrast only (`checks: ['contrast']`, since v0.47.0). A match needed to reach screens is played once per re-check (`sharedSetup`, since v0.47.0). The full walk stays for the one sweep at the end.                                                                                                                                                                                                                                                                                                                                                                                                                                 | A full walk after every fix repeats what the fix cannot have changed.                                                                                                                                          | review                                                                                     |

### The fit grows (since v0.58.0, K158)

Owner release of 2026-12-09, on the wishes of Bingo and Mini Games, for every game. `settle` (`useFitScale`,
`watchFit`) finds the **largest scale at which the fixed parts fit**: below 1 as before (scale floor 0.6), and
now above 1 too, up to **one ceiling for every game, 1.5** (`FIT_FLOORS.ceiling`, `--sk-fit-ceiling` in
`fit.css`, equal in `tests/fit-floors.test.ts`). Why 1.5: a 1920x950 window is 1.32 times a 1280x720 one by
height, so 1.5 leaves room for wider windows. `FIT_FLOORS` is exported from the package entry.

- **Growing is the default.** A screen that wants the old behaviour (1 at most) passes `grow: false` in the
  fit options (`useFitScale(game, signature, self, { grow: false })`).
- **Text grows with the scale, each size capped at the next larger token:** small at body, body at lead, lead
  at title, title at the ceiling times itself (`--sk-fit-font-size-*`, `css/fit.css`). No game writes a text
  cap of its own (K14, K155): the kit's cap holds for all. Below 1 nothing changes.
- **Both axes count.** `settle` measures the height and the width and the tighter one decides, so a card
  wider than a phone window at a 32 px root font shrinks to it. A part that scrolls sideways by design
  (`overflow-x` other than visible) counts by its own box.
- **What a fit changes, and what it never does.** It changes only what the screen's sizes multiply by `--fit`
  (the kit's scaled text, the ball, the start card's gaps and paddings). It never changes the root font (a
  reader's larger text is never scaled below what they chose), a pointer target (44 px at every scale, 24 px in
  a dense list), a size a game wrote in px, or a floor.

### The fit's guarantee (since v0.60.0, K168)

A screen meant to fit shows everything in one view with no scrollbar, in every desktop window from 1024 x 600 CSS px up, at any browser zoom and display scale (1280 x 630 and 1279 x 663 at devicePixelRatio 1.5 are must-fit windows); its text never goes below the 14 px floor, the fit floor stays 0.6, and the docked chat strip stays within 100 to 190 px (the fit never scales it). **Fits means not one pixel over:** `settle` keeps 1 px of the box's height back for rounding and lets a width stand up to 1 px past the box (`ROUNDING_PX`; a box's size is whole px, its content's is not, so a fraction of a pixel never shrinks a screen), counts the root's own padding and border after its last part, and measures box and content in the same CSS px, so no overflow is left but such a fraction of a width; it fits again on every notification of `viewMarks` (load, resize, `sk-root-font`) and on a change of the root font size itself (a 1 rem gauge), so a browser font setting refits without a resize. **Scrolling is the last resort, and the only one besides the phone layout:** in a window under 1024 x 600, where the fit at its 0.6 floor cannot hold the screen, the fit marks the root (and the box that holds it) `data-sk-fit="scroll"` (else `fit`), and the screen scrolls as a whole, whatever `overflow` the game gave its box, with the kit's thin scrollbar and "More below"; it is not shrunk further, it does not switch to the phone layout, nothing is cut. The kit's game bar, phase strip and app header grow with the fit above 1 by `max(1, --fit)` up to the shared 1.5 (below 1, and for the 44 px targets, nothing changes); the header's fold is decided at scale 1, so it never depends on the fit, and an unfolded header grows only as far as it keeps one row (v0.60.1). A part that ends flush with the box's bottom edge (a grid or flex that fills it) is measured at its natural height, so a layout that fills its box fits when its content does; the settled scale is the largest hundredth that fits, so a larger window never settles on a smaller scale; and the echoes of one fitting (a box that answers the scale with a new size) fit again at most three times in a row (v0.60.2). A game writes no zoom or size rule of its own (K155) and no `overflow: hidden` it needs to fit. The probe reports a `scroll` mark at 1024 x 600 or more at the default font where the marked screen overflows (`fitScrolls`; since v0.65.1 a mark on a screen that a game's rule on it made fit is no finding) and any clipped content inside a fitted root (`clippedFits`). The kit proves all of it once, for every game, on its fitted test screen (`showcase/fitGuarantee.spec.ts`, 23 windows, in the sweep workflow's `fit` job and nightly); a game's sweep checks its own screens at the kit's check sizes and 32 px, and the kit's proof covers the windows in between.

**Fit states a game reads, by marks and not by scale numbers** (v0.64.1 and v0.64.2). The fitted root carries `data-sk-fit-scale` once its first fit has settled (set before the first paint, never removed; a look that finds the same scale writes nothing), `data-sk-fit="fit|scroll"` and, while the screen is fitted down to its floor, **`data-sk-fit-floor`** (since v0.64.2: set where the scale is the game's floor, taken off where it is not; a screen that never changes size has none). A game's list that gives way by whole rows at the floor keys on that attribute, never on a number such as `--fit: 0.6`, which the next floor would make wrong. An animation that must not play while the fit still restyles the screen takes the class **`sk-after-fit`** (it stays paused until `data-sk-fit-scale` is there).

### The strip never changes a box's height (since v0.66.11, K207)

The strip is the scroll box's bottom border while it scrolls. A box with a limit on its height (a maximum, a fixed or
flex height, a cut, a grid track) keeps its outer height whether the strip shows or not: it is `border-box`. A box
whose height follows its content has no limit, so nothing in it can scroll for want of room: what lies past its edge is
a row moved by a transform (Bingo's standings: a row that slides up is 1 to 18 px past the box for half a second), and
the strip made the box 22 px higher each time it came and lower each time it went, the page jumping with it
(1123 against 1101 px at 390 x 844). `src/scrollLimit.ts` `limited(box)` asks it before a box counts as scrolling: with
its height and maximum released for a moment, and what its parent holds it by (a column flex's basis; a row flex's or
a grid's alignment, never a column's, where it would narrow the box and rewrap its text: Bingo's standings panel is a
column flex), a box as high as it stands is not limited, has no strip and no sign. The sign's words are out of flow, so the sign showing or hiding in a limited box changes nothing either
(`showcase/stripHold.spec.ts`). Nothing moves after the user scrolls (K204) is untouched: the probe puts the position
back.

A screen that is still over at its floor is never cut flat. The fit marks it `data-sk-fit="scroll"` and its box scrolls with the sign; where a scroller of the game's own lies between the parts and the box (`overflow: auto` on a grid: Mini Games' `.round-result`), it takes the overflow itself, so the kit gives every such scroller inside the box (more content than height) the strip and the sign while the screen is over (`src/fitInner.ts`). Scrolled to the end, every panel's bottom edge stands whole above the strip. What a game does: nothing; where the screen is over at the floor by a few dozen px (Seasonal Target's right column at 0.60), the column is the game's to shorten.

### A part that gives way first (since v0.66.11, K207)

A game marks a fitted part `data-sk-gives-way` (owner decision of 2026-12-22). Where the screen does not fit at
scale 1 with it, the fit drops the marked parts before it scales anything below 1, the last in document order first
and only as many as are needed (`data-sk-gave-way` on the part, `display: none`); where the screen fits at 1 or
more with it, it stays. Each fitting starts with every part shown again, so the decision depends on the content and
the window only, never on the path (K203): a larger window brings the part back. The part is a nicety, never the
only place a fact is told. Mini Games' Mind Games winners' board (`.mg-winners`) is the first user. A game does not
hide the part by a rule of its own (`display: none` on a view); it marks it. Checked by `src/fitGiveWay.test.ts`
and `showcase/giveWay.spec.ts`.

### The docked chat strip's height (since v0.58.0, K159)

Owner release of 2026-12-09, on the wishes of Bingo and Mini Games. The strip's height is one custom
property, **`--sk-dock-strip-height`**, read at **every desktop window height** (it was 190 px fixed from 760 px
high, and 100 to 190 px below): any value from 100 to 190 px, set on `:root` or on any parent of the docked
screen, so a game sets it **per screen** (Bingo: the result page alone). Unset it is 190 px, and in a window
under 760 px high 100 px, as before. `--sk-dock-low-height` (K142) keeps working, but only below 760 px and
only where the new property is unset; it is **deprecated** and goes in a later major version. The call slot
and the result's floor follow the real strip height, which `dockStripHeight(windowHeight, element)` and
`useDockReserve(from)` answer in a script (`from`: the parent that holds the property, the page by default).
This is one of the two choices the kit offers a game (K155): no game-own number.

#### Choosing the strip height before a plan (since v0.58.0, stated in v0.63.0)

For a screen that plans its own layout (Cases' stage) and lets the chat give way first. The strip takes
exactly its change from the content above it, so the game knows the room for every height before it plans:
read, choose, write and draw in one task, before the paint. There is no second plan.

1. **Read** the room as the page is now, and the strip's height now: `dockStripHeight(window.innerHeight, shell)`.
2. **Work out** the room with the strip at the screen's own height (`full`): `room - (full - now)`. It does
   not depend on what was chosen last time, so the next look reads the same number.
3. **Choose** one height from 100 to `full` for that room (pure: nothing is written yet).
4. **Write** `--sk-dock-strip-height` on a parent of the docked screen and draw the plan, in the same task:
   in a `useLayoutEffect`, or in an animation frame's callback. Never inside a `ResizeObserver`'s own
   callback: a size changed there is the browser's "ResizeObserver loop" notice.

```ts
const now = dockStripHeight(window.innerHeight, shell);
const room = arena.offsetHeight - (FULL - now); // the arena's height with the strip at FULL
const strip = chooseStrip(room); // the game's own, 100 to FULL
shell.style.setProperty('--sk-dock-strip-height', `${String(strip)}px`);
draw(plan(room + (FULL - strip)));
```

Where the planned box is observed, the write makes the observer look once more; it reads the same room and
plans nothing. This holds for a box that takes all the room the strip leaves, on a desktop (a phone has
no strip). A screen fitted with `useFitScale` around the planned box may still settle on another scale after
the write: plan for the scale as a reading of its own.

**The docked content's Tab stop.** The content box (`.sk-docked-main`, the group "Game screen") is a Tab stop
only **while it scrolls** (`useScrollTabStop`), not always (v0.27.0 gave it one for keyboard access; that stays
where it scrolls: axe `scrollable-region-focusable`).

### The chat tells the website its view (since v0.58.0, K160)

Owner decision of 2026-12-07, built in v0.58.0, for every game that frames the website's chat
(`WebsiteChatFrame`). The kit's chat frame posts a host message to the website's embed
(EMBED.md's postMessage API, `source: 'seasonal-chat-host'`):

```json
{ "type": "view", "view": "strip" }
{ "type": "view", "view": "open" }
```

- **`strip`** while the chat is the docked strip or the phone's closed bar; **`open`** while the full chat
  window or the phone's sheet is open (on a desktop the dock is always the strip).
- Sent on connect, **on every change**, and again after every `ready` of the frame (a frame that loaded or
  reloaded has not heard it), next to `visible`. Only posted at the chat's origin, only these two fields.
- **The contract line for the website** (its own task): show the pin bar only in `open`. The kit only sends.
- `useDockSight()` carries it as `view` for a game's own frame in the dock; `connectChat({ view })` is the
  link's option (none: no `view` message, as outside a dock). The stand-in website's chat frame keeps every
  host message in `window.received`, so a test reads it there (`FRAME_MESSAGES.chat.view`).

### The stand-in website sends a figure (since v0.58.0, K161)

The stand-in website's authorize answer carries `X-Acting-User-Figure` for every member, as the website does
(K153), so `identityFrom` gives `figure` in a game's tests. The admin and the organiser each have one fixed
figure; members cycle through four fixed ones by id (same id, same figure). A test passes its own with
`StandInMember.figure`; `STAND_IN_FIGURES` lists the fixed set.

### The view's marks on the page's root (since v0.58.0, K164; every switch point since v0.59.0, K167)

The kit decides every shared switch point in one function (`src/viewMarks.ts`), from the window's size and the computed root font size, in root-font steps (rem): the px value at a 16 px root font divided by 16. It follows a browser's font setting and a root font set on the page (the sweep and sk-compare dispatch `sk-root-font` after setting it), on load, resize and `sk-root-font`, and marks `<html>` while any kit component that has a switch point is mounted (the dock, the game bar and header, the result, the call slot, the ball and the phase strip call `useViewMarks`; `useDockView` is the same for a game's own component). A mark with no value is on, absent is off:

| Mark                                        | On when                                                                      | Rem                |
| ------------------------------------------- | ---------------------------------------------------------------------------- | ------------------ |
| `data-sk-view="desktop"` or `"phone"`       | phone: narrower than the width below, or in portrait (a square too)          | 56.25 (900 px)     |
| `data-sk-under-640`, `-600`, `-400`, `-360` | the phone's steps: at most 40, at most 37.5, at most 25, under 22.5 rem wide | 40, 37.5, 25, 22.5 |
| `data-sk-two-columns`                       | the result's two columns: from this width, portrait or not                   | 56.25              |
| `data-sk-signed-in-as`                      | "Signed in as" shown: from this width                                        | 100 (1600 px)      |
| `data-sk-low-strip`                         | the low strip and the call slot with it: under this height                   | 47.5 (760 px)      |
| `data-sk-low-sheet`                         | the phone's open chat shrinks: at most this height                           | 40 (640 px)        |

The kit's CSS has no media query on a width, height or orientation: it switches on these marks, with `:where(html[…])` so a rule keeps the specificity the query gave it (tests/switch-marks.test.ts). A game's CSS may read them as a hook for a part's look, `html[data-sk-view="phone"] .x { … }`: no second switch point (K155), so a rule there changes a look, never a size by window. At a 32 px root font a 1280 × 720 window is 40 × 22.5 rem: a phone with the low strip and the low sheet. `foldBelow` and the call slot's and the strip's heights count px at a 16 px root font (`viewWidthPx`, `viewHeightPx`). The fit floor stays 0.6. (The figure's `<svg>` has its own `data-sk-view`, `full` or `bust`; the two are on different elements.)

### The sweep in parts (since v0.54.0, K145)

A game's full sweep can take about an hour on one runner (Cases: some 300 combinations of screen,
size, font and theme). The owner's rule of 2026-11-23 keeps the full checks on GitHub, so the
sweep can be walked in parts that run side by side:

- `SK_SWEEP_SHARD=i/n` (or `shard: 'i/n'` in the sweep's options, which wins) makes one run walk only
  its part: the screens are numbered from 0 in the order they are walked, **counted over every
  `sweep` call of the process** (since v0.56.0, SC-N35), and screen k belongs to part `k mod n + 1`.
  So a spec may call `sweep` once with all its screens, once per screen (state carried from one
  screen to the next), or a mix: every screen, so every combination of it, is in exactly one part.
  The calls must come in the same order in every part, as one test of one worker makes them (the
  count starts at 0 in each process: a retry in a new worker would count again, so a sweep spec runs
  without retries). A call whose screens all belong to other parts walks nothing and returns 0,
  quietly. The screens of one `sharedSetup` stay in one part and its setup runs once there. Unset or
  empty is the whole walk, as before, and such a call is not counted. A text that is not `i/n` (1 to
  n, n up to 256) is refused, loudly. Never more parts than screens: a part with none passes. The
  count the sweep returns is that of the part's own looks; a floor of a screen in another part is not
  this part's to check.
- The job shape is `docs/templates/sweep.yml`: a matrix of parts (three is the advice), each job its
  own runner that starts the game's test stack and the dock's stand-in website (the game's
  Playwright `webServer`) and walks its part with the blob reporter, and one `summary` job after
  them that merges the blobs (`playwright merge-reports`) into one report and one list of every
  finding, and is red where a part is red or did not run. Each part names its blob
  `report-<job index>.zip` (`PLAYWRIGHT_BLOB_OUTPUT_NAME`, since v0.56.0): with the default name
  every part's blob is `report.zip`, the summary's download keeps one of them, and the merge fails
  (SC-N35, Cases run 47714136469). The kit runs the template on its own showcase
  (`.github/workflows/sweep.yml`, `pnpm sweep`), and its summary also checks that the three parts
  together walked every screen exactly once.
- **Parts make the sweep faster, not cheaper.** Every part installs and starts the stack again, so
  three parts of 20 minutes cost more GitHub minutes than one run of 60. Use them where the
  waiting is the cost, and never more parts than the walk has screens.
- Not built: several pages inside one part (a game's own `workers` and a second page would share
  one stack and one database, which the sweep's setups do not expect); it waits for a game that
  needs it.

### Every task

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Enforced by                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **A local audit before a task's first push, and after every red security job** (owner decision of 2026-12-01, K132, for every game and the website): the package manager's audit for high and critical advisories over all dependencies, development ones included (`pnpm audit --audit-level high`; `npm audit --audit-level=high` in an npm project), and what it reports is fixed in the same push. It is not a hook: the pre-commit hook stays fast and offline. gitleaks, the licence check and the image scan stay on GitHub. Why: on 2026-12-01 one small change in Mini Games needed three CI runs of 13 minutes each (46598586130, 46600858954, 46602890030), the first two red on advisories published that night (engine.io GHSA-v775-f652-7rv6, cross-spawn GHSA-ghv9-86vm-4v8m) that a local audit shows in about ten seconds; the kit and the website met advisories of that night the same day. | review                                                                                                                    |
| **Backups on the owner's PC follow one standard** (owner decision of 2026-12-01, K133, every game and the website): one folder `SeasonalBackups\<product>`, the 30 newest kept, a log, one daily staggered Windows task, the kit's `ops/pull-backups.ps1`. [docs/OPERATIONS.md](OPERATIONS.md#backups-on-the-owners-pc-since-v0450-k133).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | review; `ops/test/pull-backups.Tests.ps1` (CI job `ops`) for the script                                                   |
| **Read `docs/HOW-TO-CHECK.md` before the first check** (K156, owner decision of 2026-12-09, every game and the kit): the repository's sheet of exact check commands. What had to be searched, guessed or retried goes into it in the same commit; a sheet that does not answer is a defect of the sheet. [The check sheet](#the-check-sheet-k156).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | review                                                                                                                    |
| CI cancels a run that a newer push to the same work branch has replaced (`concurrency` with `cancel-in-progress` except on `master`), as the kit, Bingo Royale, Mini Games and Seasonal Cases do.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `ci.yml`                                                                                                                  |
| Never re-run a check on an unchanged tree.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | review                                                                                                                    |
| **A game's full browser suite runs nightly** (`schedule`) and on `workflow_dispatch`, not on every pull request (K106). A pull request runs the unit tests, the static checks and the browser specs of what it changed. A red nightly run is fixed before the next merge. The kit's own browser specs keep running on every pull request (K113): they take about two minutes and a kit defect reaches every game.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | the game's workflows (`browsers.yml` in Mini Games and Cases); the kit's `ci.yml`; review                                 |
| Long logs (an install, a delivery proof, CI job logs) go to a git-ignored folder (the kit's `logs/`, Bingo's `reports/logs/`) and only the failing part is read. Pictures of a change that can alter a screen are looked at at full size (K171); elsewhere, check with assertions. When it waits for CI, with one blocking command (`gh pr checks <n> --watch`, `gh run watch <id>`), not by polling. Read large files by searching first. A flaky test is fixed at its cause the first time it flakes.                                                                                                                                                                                                                                                                                                                                                                                                        | `.gitignore` (the folders); CLAUDE.md "Working cheaply"; review for the rest: reading and waiting habits cannot be tested |

## The repository and the kit

- **Layout.** A game keeps its web client, its server and its shared contracts apart (Mini Games
  and Bingo: `apps/web`, `apps/server`, `packages/contracts`). Every source file starts with its
  header (see Hygiene).
- **The kit pin.** A game depends on the kit by tag, never by branch:
  `"@seasonal/kit": "github:weudlll-cyber/seasonal-kit#vX.Y.Z"` ([README](../README.md)). Its
  lockfile pins the tag's commit and its hash, so a moved tag would fail the install. Tags never
  move ([RELEASING.md](RELEASING.md)). A game moves to a new version in its own PR, with the
  owner's word (K1), following the CHANGELOG's "Migration, per game".
- **The package says what it may drop.** `"sideEffects": ["**/*.css"]`: a bundler may drop unused
  JavaScript and always keeps a stylesheet a game imports (K58, `tests/package.test.ts`, and the
  delivery proof bundles a consumer).
- **No install scripts.** The kit ships its compiled `dist/`; a game installs with scripts off
  (`ignore-scripts=true`) ([DELIVERY.md](DELIVERY.md)). Enforced: CI `verify` ("dist/ matches
  the source") and the delivery proof on every tag.
- **A part the kit lacks** is a stand-in: built as small as possible, under its own folder
  (Seasonal Cases' `packages/ui/src/pending/`), with a header line naming the kit BACKLOG item it
  waits for and a row in the game's BACKLOG as an adoption item, and removed when the kit has it:
  the move to that kit version is a dated decision of the game (Cases D40) that replaces every
  stand-in the kit now has ([ADOPTION.md](ADOPTION.md), "Seasonal Cases"; Cases' CLAUDE.md "The
  kit"). Never a second copy of a kit part. Enforced: review. No test can tell what the kit
  "could hold"; the CHANGELOG's "Migration, per game" names the stand-ins a release replaces.

## Security

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                    | Enforced by                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No secret in a repository: keys, tokens and passwords live in the server's environment. A recovery key is its own secret, never the TOTP key (K20).                                                                                                                                                                                                                                                                                     | gitleaks: pre-commit hook and CI `gitleaks`                                                                                                                           |
| Every input from outside is checked before use, strictly: headers, query, body, messages between frames. Unknown fields are dropped, never passed on.                                                                                                                                                                                                                                                                                   | the kit's checks and their tests (`identityFrom`, `parseChat`, `parseSeasonFeed`, `openRoundsPage`)                                                                   |
| A sign-in trusts only the TCP peer and the proxy's secret, never a forwarding header (`websiteSignInCheck`, `req.socket.remoteAddress`).                                                                                                                                                                                                                                                                                                | `src/server/identity.test.ts`; ADOPTION "Risks"                                                                                                                       |
| Every route that costs something has a rate limit (`RateLimiter`, a fixed rule or one read per request).                                                                                                                                                                                                                                                                                                                                | the game's integration tests; `src/server/guards.test.ts`                                                                                                             |
| Privacy from the first commit, not only before production: the players are in the EU, so GDPR applies (Bingo's spec 03 §19, "GDPR baseline"). A game writes down every item it stores about a player: what, why, how long, deleted when, for each mode (Bingo's `docs/PRIVACY-DATA.md` is the model). Its database holds no real name, address, IP address or payment data.                                                             | review; no test found that fails when a column is added without a row. The pre-production review greps the migrations against the page (Bingo's prod-readiness.md §5) |
| A player can delete their account themselves and the personal data goes, while match results stay under an anonymous placeholder name so others' placements stay right; a player can export their data as JSON. No third-party trackers, no ads, no external fonts or CDNs at runtime (Bingo's spec 03 §19). The website's own privacy page says the same for its members (`server/src/info/seed/privacy.md`, per its `docs/CALLS.md`). | the game's tests of `DELETE /me` and `/me/export` (Bingo's spec 05); `tests/fonts.test.ts` for the kit's fonts, which are files, never a CDN                          |
| The log never holds a password, recovery code, session token or e-mail address: a failed mail is logged by its error code only; a token never travels in a URL's query or path (a reset link's token is after `#`); the log is rotated by size.                                                                                                                                                                                         | Bingo's `mailer.test.ts` (it failed first, prod-readiness.md §6); the pre-production review's grep over every log call                                                |
| A sign-in's failures are braked with `FailureBrake`, in every game of the kit: the route asks `braked(key)` before the password check and calls `failed(key)` on a wrong one, so only failures count (K46). It replaces `RateLimiter` for sign-in only; `RateLimiter` stays for the other routes. The website keeps its own brake (K49).                                                                                                | `src/server/failureBrake.test.ts`; the game's sign-in tests                                                                                                           |
| The website sends HSTS for every route of the host, the game's routes included. A game leaves HSTS to the website in a website install and sets no `add_header` of its own in an nginx route file, or the server's HSTS is lost in that location (website `docs/DEPLOYMENT.md`, "HSTS for the whole host", master `046ec70`).                                                                                                           | the website's `deploy/test/games.test.sh` (real nginx and Caddy with a game's route file) and `server/test/securityHeaders.test.js`; the game's route file in review  |
| A server never fetches a URL it was handed without its guarded fetch: https only, public addresses only, no redirects, a timeout and a size limit. The kit's `guardedFetch` is that fetch (K62); the season feed reader takes it, or the game's own.                                                                                                                                                                                    | `src/server/guardedFetch.test.ts`, `guardedAddress.test.ts`; the game's fetch tests                                                                                   |
| Two-factor sign-in with TOTP and recovery codes stored as HMAC-SHA-256 with the server's key (K20); legacy SHA-256 codes keep working (K27).                                                                                                                                                                                                                                                                                            | `src/server/totp.test.ts`, `recoveryCodes.test.ts`                                                                                                                    |
| A return path stays on the site (`safeNext`); the chat frame is sandboxed (K17) and sends `strict-origin`; a frame from another origin is for local development on a loopback host only (`OriginChatFrame`).                                                                                                                                                                                                                            | `src/server/guards.test.ts`, `src/react/dock.test.tsx`, `casesRequests.test.tsx`                                                                                      |
| A Content Security Policy and framing headers on every page (`frame-ancestors`: the website only). The kit's `securityHeaderSet` is that policy as data (K63); a game hands it to `securityHeadersHook` and sets no HSTS of its own.                                                                                                                                                                                                    | each game's security pass ([security-pass.md](security-pass.md) is the kit's)                                                                                         |
| Dependencies are scanned and pinned exactly; actions are pinned to a full SHA, every job has a time limit and the least permissions; Renovate updates them in reviewed PRs, never automerged.                                                                                                                                                                                                                                           | CI `osv-scanner`, `analyze` (CodeQL); `sha_pinning_required` (K24); `tests/renovate.test.ts`, `tests/workflows.test.ts`                                               |
| Before a minor or major release, a security pass with a fresh, independent reviewer.                                                                                                                                                                                                                                                                                                                                                    | [RELEASING.md](RELEASING.md) step 2; [security-pass.md](security-pass.md)                                                                                             |

## Hygiene

| Rule                                                                                                                                                                                                                                      | Enforced by                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Every source file starts with a header: what it is, why it exists, where it came from (repository, path, commit). Important blocks get inline comments.                                                                                   | CLAUDE.md "Hygiene"; review                                                          |
| A file has at most 300 lines (a test 400), a function at most 60, a complexity of at most 12. Split by responsibility.                                                                                                                    | ESLint `max-lines`, `max-lines-per-function`, `complexity` (CI `verify`, pre-commit) |
| No dead code, no unused variables or exports, no `console.log` outside the CLI scripts.                                                                                                                                                   | ESLint `no-unused-vars` (TypeScript), strict `tsc`; review                           |
| Search before writing a helper; name each reused one in the report.                                                                                                                                                                       | CLAUDE.md; the PR's report                                                           |
| No duplicated parts: what the kit has, the game takes from the kit. A shared class, keyframe, data attribute or custom property is `sk-` / `data-sk-` / `--sk-` prefixed (a custom property since v0.14.0; `--fit` is the one exception). | `tests/prefix.test.ts` (K7, K31, K45); ADOPTION.md                                   |
| Formatting is Prettier's.                                                                                                                                                                                                                 | pre-commit hook; CI `verify` (`format:check`)                                        |
| The season colours are the website's, never edited by hand.                                                                                                                                                                               | CI `verify` (`scripts/season-check.mjs`, K3)                                         |

## How a Seasonal game looks

The values are in [css/tokens.css](../css/tokens.css) and shown in the kit's showcase
(`pnpm showcase:build`, `showcase/`); they are not copied here.

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Held by                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every colour, font, size, space, radius and shadow comes from the kit's `--sk-` tokens, never a literal in a game's CSS; a game adds only its own arena tokens, in its own file (tokens.css header; [code-review-checklist.md](code-review-checklist.md) 3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | In the kit: `tests/css-vars.test.ts` (the kit's CSS reads only tokens, `--sk-` or `--fit` properties), `tests/tokens.test.ts` (nothing game-specific in tokens.css), `tests/css-literals.test.ts` (no colour literal in the kit's own CSS but two documented). A literal in a game's own CSS: the kit has no check for it; review. |
| The season colours are the website's, copied, never edited by hand; light and dark show them equal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | CI `verify`: `scripts/season-check.mjs`, `tests/season-check.test.ts` (K3)                                                                                                                                                                                                                                                         |
| Text and controls meet WCAG AA contrast (4.5:1) in light and dark: text and muted text on the page, surfaces and card, the text on each season colour, the pill, the focus ring.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `scripts/contrast.mjs`, `tests/contrast.test.ts`; axe in CI `showcase` in both themes                                                                                                                                                                                                                                              |
| The font is Luxora Grotesk: `--sk-font-family` is `'Luxora Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif`, Bold for headings, Book for body. The files are in the kit's `fonts/` and a game loads them with `@seasonal/kit/fonts.css` ([README](../README.md)). The font belongs to the Seasonal Tokens project, which bought it; it is not covered by the kit's AGPL licence; the owner approved shipping it in the kit on 2026-11-20 (K8, [fonts/README.md](../fonts/README.md)), and the files are byte-identical to the copies in Mini Games, Bingo Royale and the website.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `tests/fonts.test.ts` (every `url()` resolves, no unused file, the family names agree, every file keeps its sha256)                                                                                                                                                                                                                |
| Text sizes come from `--sk-font-size-small`, `-body`, `-lead` and `-title`; the sweep's probe reports a visible text in none of the four (`textSizes`, since v0.41.0); on a fitted screen text is set in the scaled forms `--sk-fit-font-size-small`, `-body`, `-lead` and `-title` (the token times `--fit`, floored; the title at the display floor; defined on the fitted root in `css/fit.css`, since v0.49.0, K136; a part shown both inside and outside a fitted root writes `var(--sk-fit-font-size-body, var(--sk-font-size-body))` (the same for the others), and a part only ever inside one keeps the plain `var(--sk-fit-font-size-body)`), never in an own `max(var(--sk-floor-text), calc(var(--fit, 1) * Npx))`, and the probe accepts them in every game, so no game lists its scaled sizes (and, since v0.58.0, K163, it measures in one unit under a page zoom on the root) (`intendedTextSizes` only for a size an owner decision names, such as Bingo's ball number, K18); a scaled size never goes below its floor: `FIT_FLOORS` and `css/fit.css`, one set for every game (K14), each in px at a 16 px root font and, the target floor apart, in proportion under a larger one (since v0.42.0), and a default `--sk-floor-text` of 14 px in tokens.css for a game that loads no fit.css (K41). | `tests/fit-floors.test.ts` (every game's floors equal, fit.css equals `FIT_FLOORS`), `tests/floor-default.test.ts`                                                                                                                                                                                                                 |
| Every pointer target is 24 × 24 CSS px at least (K33, `MIN_POINTER_TARGET`, `--sk-min-target`); the touch floor is 44 px in every game at every root font (K14; 24 px in a dense list, K117), and a control takes it as its `min-height`, so it grows with its own text and never clips it; the kit's bar buttons and back link are 44 px (`--sk-hit-target`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `tests/focus-and-targets.test.ts`, `tests/fit-floors.test.ts`; axe `target-size` in CI `showcase`                                                                                                                                                                                                                                  |
| The bar's icons are strokes on a 24 × 24 grid in `currentColor`, round caps and joins, stroke width 2 (`GameBar.tsx`, `BarIconName`; the same grid and stroke for a new icon, CHANGELOG [0.12.0]).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `src/react/barBack.test.tsx` pins the `prefs` icon's grid and strokes; no test pins every icon's stroke width, so review checks a new icon                                                                                                                                                                                         |
| Light is the default, dark replaces the colours on `<html data-theme>`, and a stored choice wins over the system's setting; `browser/theme-init.js` sets it before the first paint.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `src/theme.test.ts`, `src/react/shell.test.tsx`; the showcase's screens and axe in both themes (CI `showcase`)                                                                                                                                                                                                                     |

## Tests

| Rule                                                                                                                                                                                                                                                                                      | Enforced by                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Every rule gets a test that fails without it; it is run once without the change to see it fail. No test written only for the number.                                                                                                                                                      | CLAUDE.md "Hygiene"; review                          |
| Coverage stays at 95 % or more of lines, branches and functions.                                                                                                                                                                                                                          | Vitest thresholds (CI `verify` fails below)          |
| What only a browser shows is tested in a browser: e2e (Playwright) for screens, layout measured, not read from text.                                                                                                                                                                      | the kit's `showcase/layout.spec.ts`; each game's e2e |
| Accessibility: axe with the WCAG 2.0–2.2 A and AA rules finds nothing serious, in light and dark, at desktop and phone sizes; pointer targets are 24 px or more (K33), phone touch targets 44 px; in a `.sk-dense-list` a link or a button may be 24 px with room around it (K112, K117). | CI `showcase` (required, K19); the game's e2e        |
| Text never goes below the floor (K14): `FIT_FLOORS` and `fit.css`, one set for every game, with the scale floor 0.6.                                                                                                                                                                      | `tests/fit-floors.test.ts`; the game's size tests    |
| Test data and screenshots are cleaned up: each run starts empty and leaves nothing committed.                                                                                                                                                                                             | the showcase's global setup; `.gitignore` (K16)      |
| Tests write their own database, use fixed seeds, and leave server-only changes to the server's rehearsal: [Where a check may look and write](#where-a-check-may-look-and-write-k125) (K125).                                                                                              | review                                               |
| Tests never wait on the clock: time is passed in.                                                                                                                                                                                                                                         | review (the kit's limiter and readers take `now`)    |

## Docs

| Rule                                                                                                             | Enforced by                  |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| `docs/DECISIONS.md`: the owner's decisions as dated facts, numbered, never reversed without a task that says so. | CLAUDE.md "Source of truth"  |
| `docs/BACKLOG.md`: part one open, part two done; a closed item moves to part two and names what closed it.       | CLAUDE.md "Hygiene"          |
| `docs/OPEN.md`: the questions only the owner can answer.                                                         | CLAUDE.md                    |
| `CHANGELOG.md`: every change, and for a release its "Migration, per game".                                       | [RELEASING.md](RELEASING.md) |
| Docs, headers, CHANGELOG, BACKLOG and OPEN change in the same commit as the code.                                | CLAUDE.md "Hygiene"; review  |
| Links between the repository's own files stay valid.                                                             | CI `docs` (lychee, offline)  |

## The kit parts every game uses

The exports are in the [README](../README.md); what each replaces per game is in
[ADOPTION.md](ADOPTION.md); the release of each addition is in the [CHANGELOG](../CHANGELOG.md).
Each part is held by its own tests in `src/` and `tests/` and by the showcase (CI `showcase`).
After moving the kit pin, stop the dev server, delete `node_modules/.vite` and start it again: a
running Vite keeps serving the old pre-bundled kit.

- **Header:** `AppHeader` with `BackLink` in website mode; folds into its Menu whenever its items
  do not fit (the same answer at a width however the page got there, K79), or always under
  `foldBelow` px (K40, `header.css`). The theme toggle is always
  last in the row; there is no configurable order (K43). `account.steps` draws the member's
  website step badges as small icons in the chip, only for the website's own icon addresses
  (K56); where the bar is too full, the badges give way (the first only, then none) before it
  folds (K94).
- **Game bar:** `GameBar` with `usePanels`, `useFullscreen`, `useFocusMode`, its toggles
  (`bar.css`); `back` puts the back link first (K39); the `prefs` icon; `presses` for a button
  that only sends a press (`applaud`); a panel button may name its panel with `controls`
  (`aria-controls`, K58).
- **Dock and chat:** `DockedScreen`, `ChatDock`, `WebsiteChatFrame` (`dock.css`); `withoutChat`
  for a screen with no dock (it still follows the keyboard); `useDockSight` for a game's own
  frame in the dock; `useOpenDockChat` to open the chat from the game; `useDockReserve` without a
  chat; `onUnread` for the bar's count. On a phone the open sheet is never taller than the
  space visibly left above the bar (K50): the game's root is `var(--sk-visible-height, 100dvh)`
  high, and the head and the bar stay visible.
- **The low strip** (K126): in a desktop window under 760 px high the strip is 100 px and the chat
  inside has 90 px. A game's own chat puts its messages beside its field there, so the field keeps
  its target size and two or three messages show whole at both fonts (`showcase/Fixtures.tsx`
  `OwnChat`, measured by `showcase/strip.spec.ts`). The website's chat frame lays itself out.
  Since v0.54.0 (K142) a game may set its own height for it: `--sk-dock-low-height: 150px;` on
  `:root` (or any parent of the docked screen), in px, from 100 to 190; lower or higher is kept
  inside, unset or not in px is 100, as before. The call slot is as high as the strip, and the
  result's rows and the sweep use the strip's real height, so a taller strip only means the result
  scrolls sooner in a short window (K138 keeps the first three places whole). A script that needs
  the number (a game without a chat, `useDockReserve`, the call slot's size) takes
  `lowStripHeight()`, and passes it to `callSlot` as `stripHeight`; `useDockReserve` reads it itself.
- **Call slot:** `callSlot`, `CALL_SLOT` (`call.css`). With a call id the dock's slot frames the
  website's call view (`CallFrame`, `callEmbedUrl`; K44) and follows its size; with none it takes
  no room.
- **Fit floors:** `useFitScale` and `fit.css` with the game's `data-sk-game`; `MIN_POINTER_TARGET`;
  `afterFonts` fits again once web fonts have loaded, on `useFitScale` and, through its `fit`
  prop, on `StartCard` (K48) and on a `fitted` `ResultFrame` (K55); a default text floor in `tokens.css` for a game with no `fit.css`
  (K41).
- **Result frame and start card:** `ResultFrame` (a page, or a `panel`) and `StartCard`
  (`frames.css`). With no `reveal` the frame has no reveal box and one column; an optional
  `middle` card sits between the first part and "more" (K42). `dense` makes it one card with the
  headline on one row, for a low screen (K93); `frameless` (since v0.54.0, K144) leaves out the
  kit's card around the parts (no border, ground, radius or side padding; heights, K138's
  first-rows floor and the box measure are as with the frame), for a game that runs without
  frames. The kit has no frameless `.sk-panel` yet: a game that runs without frames styles its own
  panels until then. A game still overrides none of the frame's classes. Where the result is narrower than 42 rem on a desktop window (large text; 1024 px at a
  32 px root font) head, reveal and placings stand in one column and the reveal and the placings
  each scroll in their own box (K137).
  **Where the frame may sit (since v0.52.1, K138):** the first part is as high as the box the result
  scrolls in: the nearest ancestor that scrolls vertically, at any depth, with any landmark between
  (the docked screen's group, a game's own `<main>`, a padded page box under a bar and above the docked
  chat). `useResultBox` (inside `ResultFrame`, no game code) measures it and sets `--sk-result-box` on the
  first part; `--sk-result-top` stays only as the fallback before the measure, without script and in a
  page that scrolls itself. A game wraps the frame in its own `<main>` freely; it gives the box it
  wants scrolled (`overflow-y: auto` with a height from its layout, not from its content). K138's
  floors stay: three real rows, the reveal's 4 rem, the accepted scroll. On a phone the first three
  placings are wholly in view without scrolling: where the whole reveal would push them out, they stand
  first and the reveal below them (v0.64.5, K190). A box that stops scrolling stops being a Tab stop (`useScrollTabStop`), and an ancestor that still
  scrolls with nothing focusable left in it becomes one, unnamed (v0.52.1): the game names it
  (`aria-label`) where it wants it read. A panel result keeps its
  content's height and shows its first three placings wholly before it scrolls (K138 covers panels too; the sweep's first-rows check, `floorLines` with `first: true`, finds the rows a game's own bound cuts, `panelCut`; a game floor above 3 stays valid). **A game's own first-rows floor above K138's 3 (Bingo: 7) is the game's choice, and on small screens it means the result scrolls more often**: the more rows that must be whole, the sooner head, reveal and rows no longer fit and the result as a whole scrolls (accepted exactly then, K138).
- **Sign-in:** the website sign-in in the client (`websiteSignInHref`, `signInAgain`) and on the
  server (`websiteSignInCheck`, `safeNext`, TOTP, recovery codes, `SessionEnds`).
- **Failure brake:** `FailureBrake` for the failed tries of a sign-in, in every game (K46); a
  route that can be tried in parallel takes `reserve(key)` and ends the attempt (K92); the rules
  and keys stay in the game.
- **Rate limiter:** `RateLimiter` with the game's own rules, for the routes other than sign-in.
- **Website stand-in:** `startWebsiteStandIn` of the testing entry for the browser tests of sign-in,
  chat and call in website mode (K74); no game writes its own half of the website's contract. The
  command `sk-preview` puts it before a game's dev server for the owner's look (K124); the real
  shared call is only seen on the website.
- **Load checks:** `latencies`, `inBatches` and `watchServer` of the testing entry (K73); the scenarios
  and targets stay in the game.
- **Route file:** `ops/lib/website-route.sh` writes a website install's route file for nginx or Caddy
  (K72); the game keeps the rest of its installer.
- **Backups:** `ops/backup.sh` (backup, restore, drill, the nightly timer's units) and the pull scripts,
  shipped in the package and set by `SK_BACKUP_*` variables (K61, [OPERATIONS.md](OPERATIONS.md)); the
  game wires them and keeps its own compose files and key checks.
- **Shared call** (K77, K114): `onSharedCall` on the docked screen (website mode only) puts
  `SharedCallSlot` in the dock's slot; `BackToCall` links to the live call, in the words of its `callLabel` (since v0.58.0, K162; default "Back to the call"). No game polls, stores
  an id or asks its host for one.
- **Database roles** (K90): the app connects as a role that only reads and writes rows
  (`ops/lib/db-roles.sh`, `grantAppRole` after every migration); only the migration step connects as
  the owner ([OPERATIONS.md](OPERATIONS.md)).
- **Container hardening** (K89): `read_only`, `no-new-privileges` and `cap_drop: ALL` on the app
  and database ([OPERATIONS.md](OPERATIONS.md)), held by a game's test with `findWeakContainers`.
- **The host baseline** (K88): a standalone install calls `sk_host_baseline standalone`
  (`ops/lib/host-baseline.sh`): firewall, security updates, fail2ban; the operator guide describes
  no manual steps for these.
- **The admin command** (K87): the game's command sources `ops/lib/admin.sh`, so `status`, `update`,
  `confirm`, `rollback`, `backup`, `restore`, `logs` and `uninstall` mean the same in every game; the
  game adds its own verbs ([OPERATIONS.md](OPERATIONS.md)).
- **The operator's address** (K85): an installer takes it from `sk_operator_email`
  (`ops/lib/operator.sh`, [OPERATIONS.md](OPERATIONS.md)) and keeps no address of its own.
- **Open-rounds publisher:** `openRoundsPage` behind the game's `GET /api/public/open-rounds`.
- **Season feed:** `seasonFeedReader` with `guardedFetch({ allowedHosts })` or the game's own (K62).
- **API calls** (K70): `createApiClient` with `ApiError` as the one error shape, and `useApiGet` for a
  screen's answer; the game keeps its rule for a lost session and its error sentences. A request
  that needs a second sending (a two-factor step-up) uses its `retry` (K100), no wrapper.
- **Countdowns** (K69): `useCountdown` (or `StartCard`'s `opensAt`) with the offset `clockOffset`
  measures; never the page's clock alone.
- **Season icons** (K83): `SeasonIcon` with `seasons.css`, or the files by their package paths; the
  website's drawings, never a copy in a game. They are not under the AGPL.
- **Steps beside a name** (K68): `StepBadges` with `steps.css`, in every list of names, the header's
  look; a game draws no step badge of its own.
- **Buttons, panels, fields** (K95): `components.css`'s classes, imported after `tokens.css`,
  `shell.css` and `fit.css`; a game keeps its own rules only for what the classes lack.
- **The header's look** (K96) is the kit's in every game: a game restyles neither the account
  chip, the solid "Sign in" nor the back link's height.
- **Test tools** (K66): `@seasonal/kit/testing`, for a game's own suites only: `setTheme`,
  `captureLook`, the sizes, the guards `findFixedColours`, `findSmallText` and `findLowContrast`
  (token mixes included, K102), and
  `sweep` (every screen at seven sizes, 100 % and 200 %, light and dark, with axe; K67).
- **Calls to the website on the same machine** (v0.27.0): `guardedFetch({ localOrigins })` with the
  origins from the server's configuration, never from a user's or admin's input; no plain `fetch`
  and never `allowLocal` in production.
- **A write from another site** (v0.27.0): named in `writeCheck({ crossOrigin })`, never skipped by
  a path exemption.
- **Who may frame a game** (K81): in website mode the website only (`securityHeaderSet({ mode:
'website' })`); anywhere else needs a standalone install with its `ancestors`.
- **Game bar gutter** (v0.27.0): a game whose page has its own gutter sets `--sk-bar-gutter: 0`
  instead of overriding the bar's padding. Since v0.66.4 the phone bar keeps the gutter above it too (it had the
  side inset only); `--sk-bar-gutter: 0` takes the sides and the top.
- **Phone layouts** (K65): the folded header's brand keeps its longest word, the back link's words wrap,
  the game bar's facts wrap and its buttons keep a row, with the gutter tokens' padding;
  `StartCard` without `opensIn` has no countdown. Measured in `showcase/cases.spec.ts`.
- **A compact brand below 360 px** (K131, v0.44.0): the header brand's name one size step smaller,
  in at most two lines beside the emblem. Measured in `showcase/brand.spec.ts`.
- **Session cookie, CSRF, headers:** `sessionCookie` (lifetime = the session's absolute length), `writeCheck`
  (a write names where it came from; the forwarded host only from the proxy) and `securityHeaderSet` (K60,
  K63); the game keeps its token, its session store and the admin path test.
- **Health routes:** `/healthz` and `/readyz` (`HEALTH_PATHS`), the readiness answer from `readiness`
  (K64); the game limits the routes per address and owns the probe.
- **Guarded fetch:** `guardedFetch` and `isPublicAddress` for every call a server makes to an address
  it was handed (K62).

## The frameless look (since v0.55.0, K146 to K149)

Owner decisions of 2026-12-06, for every game, taken from Seasonal Bingo Royale's arena look. All four parts are
opt-in: a game that does not import the files or use the classes sees no change. Together they make a screen of
space, small captions and thin lines, with no box around its parts.

- **The glossy ball (K146):** `import '@seasonal/kit/ball.css'` and `<Ball name="Number 7" label="7" tone="spring" />`.
  `tone` is `spring`, `summer`, `autumn` (the default), `winter` or `accent`; `color` takes any CSS colour of the
  game's own instead (`#9a7fd1`, a token). `face` is `disc` (a white disc carries the label, the default) or `tone`
  (the label on the colour). `size` is `large` (100 px at 1280 x 720), `medium` (52 px, the default) or `small` (36 px,
  24 px under 600 px wide), as the tokens `--sk-ball-size-large`, `-medium` and `-small`, each times `--fit`. The
  `name` is the ball's accessible name and says what it means ("Number 7"); the label is hidden from a screen
  reader so it is not read twice. A label of three characters does not fit a small ball: use `face="tone"` and
  one or two characters there. The ball does not move; a game's draw, drop or rain is the game's own, and under
  reduced motion that is the game's to switch off. Without React, the class is `sk-ball` with `data-sk-tone`,
  `data-sk-size` and `data-sk-face` (and `--sk-ball-tone` for an own colour).
- **The caption (K147):** `import '@seasonal/kit/plain.css'` and `class="sk-caption"` on the heading of a part
  (`<h2 className="sk-caption">Standings</h2>`). The tokens are `--sk-caption-size`, `-letter-spacing`, `-color`,
  `-space-above` and `-space-below`.
- **The plain list (K148):** `<ul className="sk-plain-list">` (rows 36 px high, 4 px apart) or
  `sk-plain-list sk-plain-list--dense` (24 px, 2 px: the dense rule). Each `li` is a row, `<li><span>Name</span><span>12</span></li>`;
  the divider is a thin line above each row after the first. A name moves to the next line as a whole, never
  broken inside. It lies in a `ScrollBox` as it is, and the fade shows below it. A game that shortens its names
  does so itself. The tokens are `--sk-list-row-height`, `-gap`, `-height-dense`, `-gap-dense` and `--sk-list-divider`.
- **Lists in prose keep their bullets (since v0.56.0, every game):** an ordinary `<ul>` or `<ol>` in text (no class,
  no role, not in a `nav`) shows its markers in both themes: disc (circle one level in), decimal, in the text's
  colour, with 1.5em of room. `plain.css` sets this above a reset of the bare elements
  (`ul, ol { list-style: none; padding: 0 }`), because a page of help or rules whose list lost its bullets reads
  as run-on text (the website's bot pages, 2026-12-06). A list that is a component has a class and its own look;
  `.sk-plain-list` keeps no markers. A list a game wants bare without a class of its own takes `role="list"`.
- **The bare panel (K149):** `class="sk-panel sk-panel--bare"` (also with `--inset`): a layout box with no border,
  ground, radius, shadow or side padding. `ResultFrame frameless` (K144) takes off the same things, so the result and
  a bare panel look alike.
- **What stays the game's:** the draw machine, a card's cells, the ball rain, rank moves and medals, the type
  scale beyond the caption, and the game's own colours (Bingo's violet).

## The player figure (K153)

Owner decisions of 2026-12-07, for the website profile and every game. A figure is a small person the kit
draws as SVG from a short code: no uploaded picture, no image file, no gender asked or stored.

- **Showing it:** `import { Figure } from '@seasonal/kit/react'` and
  `<Figure code={identity.figure} fallbackSeed={identity.subject} name="Walter's figure" size={64} />`. `size` is the
  height (CSS px or any CSS length); the width follows the view. `decorative` hides it from a screen reader where
  the player's name stands beside it. Without React, `figureSvg(spec, { view })` from `@seasonal/kit` gives the SVG
  string (it also runs in Node, on the website's server).
- **Bust or full:** `view="bust"` is the head, hair, beard, glasses, headwear and the shoulders with the top, square,
  for lists and chat (24, 32 or 48 px). `view="full"` (the default) is the whole figure, 3:4, with arms, legs, held
  item and wheelchair (64 px and up).
- **The header and the fallback:** at sign-in the website sends the code in `X-Acting-User-Figure`; the kit's
  `identityFrom` keeps it as `identity.figure` only when `parseFigure` accepts it. Absent or invalid is no figure,
  never no identity: the game then passes `fallbackSeed` (the website user id) and `Figure` draws
  `randomFigure(user id)`, the same figure every time, also after the catalogue grows: it draws from a frozen table of its own (parts added later are never drawn at random) and with weights, so random figures are calm (a wheelchair about 1 in 20, headwear 1 in 5, glasses and a beard 1 in 4, and half of them hold nothing). Without a seed an invalid code draws nothing.
- **The code:** only `[0-9a-z]`, a fixed length per version, the first character the version (version 1: 19
  characters). `figureCode(spec)` writes it, `parseFigure(code)` reads it strictly (anything else is `undefined`,
  never a throw). Part ids are append-only, so a stored code stays valid; the catalogue (`FIGURE_BODIES`,
  `FIGURE_ITEMS`, `FIGURE_CLOTHING`, …) gives every part's id, key and English name for a picker.
- **The expression override:** `expression="laugh"` (or `smile`, `wink`, `cool`) shows another expression for a
  moment, e.g. when the player wins; only the face changes. `pose` is `'default'` or, since v0.58.0 (K164), `'cheer'`: both arms up, static (an item stays in the right hand); moving poses stay BACKLOG 144.
- **The groups and pivots (built for animation later):** each moving part is its own `<g>` with
  `class="sk-fig-<name>"`, `data-sk-part="<name>"`, its pivot (the joint, in the full view's 120 x 160 units) in
  `data-sk-pivot` and `transform="translate(pivot) rotate(turn)"`, so the group's own drawing has the joint at 0 0.
  Left and right as seen.

  | Group                                               | Pivot                                                       |
  | --------------------------------------------------- | ----------------------------------------------------------- |
  | `figure` (the whole)                                | none, for a jump: add a translation                         |
  | `head`                                              | the neck, 60 54                                             |
  | `face` (inside `head`)                              | the head's centre, 0 -20                                    |
  | `arm-left`, `arm-right` (sleeve, hand, held `item`) | the shoulder: 49.5 61 and 70.5 61 slim, 44.5 and 75.5 broad |
  | `item` (inside the raised arm)                      | the hand, 0 38                                              |
  | `leg-left`, `leg-right`                             | the hip: 53.5 and 66.5 slim, 51.5 and 68.5 broad, at y 98   |
  | `seated-leg-left`, `seated-leg-right`               | the hip, 57.5 100 and 62.5 100 (thigh forward, shin down)   |
  | `wheelchair` (side view)                            | the seat's middle, 60 104                                   |

  A later motion (wave, cheer with both arms, nod, jump, walk) only changes a group's rotation or adds a
  translation; it never redraws the figure. Any motion respects `prefers-reduced-motion`: the figure then stands
  still. `Figure` draws the SVG as an `<img>` today (no HTML set from a string); the animation task draws it inline
  so the groups can move (BACKLOG 144).

- **Light and dark:** every shape has a dark outline and the whole figure a light rim, so it reads on both themes;
  the face lines are dark on the five lighter skin tones and light on the three darker ones (3:1 or more, tested).

## Test rounds (K139)

Owner decisions of 2026-12-03, for every game. A test round lets the owner try the real game while it is public, and before it is.

**The rules**

- A host or an admin can start a round marked as a test round, in any game, also while real rounds run. The marking is chosen at start (default off) and never changes afterwards.
- Testers are granted per game by a website admin, like "May host". Only testers, hosts and admins see and join a test round; for everyone else it does not exist: not listed, not joinable (a join link answers as an unknown round).
- Every screen of a test round shows the "TEST" badge.
- A test round counts nowhere: no leaderboard, no stats, no member-profile result (the member-summary route) and never the public open-rounds feed.
- An admin can delete one test round or all test rounds of a game at once. Deleting never touches a round that is not a test round.
- While the game's card on the website is "Coming soon", the game admits only testers, hosts and admins; everyone else sees the notice.

**What the website sends** (since v0.52.0 this is the website's real delivery, its `docs/GAME-INTEGRATION.md` "Test rounds"; v0.50.0 and v0.51.0 had the stand-in say the second header on every request, which the website does not; a missing header is `false`, which is today's behaviour):

| Where                                     | Value                                    | Meaning                                                                                                 |
| ----------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `x-acting-user-can-test`, sign-in         | `"true"`/`"false"`                       | The account is a tester for this game; an admin is `"true"`. Hosting is not testing.                    |
| `x-game-testers-only`, sign-in            | `"true"`/`"false"`                       | The game's card is "Coming soon". On both authorize answers: the member's and the guest's.              |
| `testersOnly` in `GET /api/public/season` | object from every game slug to a boolean | The same flag, current, for guests too: `{ "bingo": false, "race": true }`. Cache `public, max-age=60`. |

**The header is not on every request.** The game routes are proxied straight to the game, so `x-game-testers-only` arrives once, with the sign-in's authorize answer (`<base>/auth/website`), and a game must never expect it on a later request. A game that read it per request (v0.50.0's stand-in allowed that) stops seeing it and treats the game as open: switch it to the steps below.

**How a game gets the signal, and which value wins**

1. At the sign-in, read the authorize answer's headers (`identityFrom` for a member, `testersOnlyFrom(headers)` for a guest) and keep the flag with the session, with the time of the sign-in.
2. For a guest, and for a value that is current, read the season feed: `testersOnlyFromSeason(feed, slug)` on the parsed feed, and keep it current with `testersOnlyWatcher({ reader, slug })` on the kit's existing `seasonFeedReader` (the same reader the game uses for the season; K62's guarded fetch). `await watcher.current()` re-reads the feed at most once a minute, the feed's own cache time, however often it is called; it keeps the last good value when a read fails, and gives `{ testersOnly, at }`.
3. The newer value wins: the feed read after the sign-in beats the sign-in's header (`at` against the sign-in's time); the header beats an older feed read. An absent field or slug is `false`.
4. `mayEnter(identity, testersOnly)` keeps its signature: pass the winning value as its second argument.

**What the kit gives** (`@seasonal/kit/server`, `/react`, `/testing`; all additive, nothing changes until a game uses them):

- `identityFrom` reads the headers into `canTest` and `testersOnly` (exactly `"true"`; a joined repeat fails closed), and `mappedRoles(who, { tester: true })` gives `tester` beside `game_admin` and `organizer` only for a game that has that role (default off since v0.52.1: every website admin is a tester, so a game without the role would fail its admin's sign-in; `canTest`, `mayJoinTestRound` and `mayEnter` read the identity, not the mapped role). `testersOnlyFrom(headers)` reads the second header where there is no identity (a guest), on the sign-in's answer.
- `mayJoinTestRound(identity)`: a tester, a host or an admin, never a plain member or a guest. `mayEnter(identity)` (or `mayEnter(identity, testersOnlyFrom(headers))`): everyone while the game is not testers-only; only those three while it is, a guest never.
- `TestBadge`, `TestersOnlyNotice` and `TestRoundSwitch` (React). The kit has no host controls of its own, so the switch is for the game's own start controls.
- The stand-in and `sk-preview`: a "Preview Tester" member, `--can-test`, `--testers-only` and `setTestersOnly`, so a game tries both sides locally (OPERATIONS). Since v0.52.0 the stand-in delivers the flag as the website does: on the sign-in's authorize answer (member and guest) and in its season feed's `testersOnly`, never on every request. Since v0.53.0 the preview's page has a button that turns the flag on and off while it runs, so both states are tried in one session (OPERATIONS). Since v0.54.0 the stand-in's chat and call pages follow the theme the game shows (a dark ground and light text for `dark`, the browser's scheme for `auto`), and their label says the theme they show now, also after the game's `theme` message.

**What each game does itself** (the kit cannot: it is the game's data):

- **Store** a test flag on each round, set when the round is created and never updated, default `false` (existing rounds are `false`). A start request carries the host's choice; only a host or an admin may make it `true`.
- **Filter**, in the query and not in the view: the leaderboards, the stats, the member-summary route and the open-rounds feed leave test rounds out for everyone, testers included. Any list of rounds (lobby, history, admin) shows a test round only to a tester, a host or an admin, and every route by round id answers as for an unknown round to anyone else (`mayJoinTestRound`).
- **Show** the `TestBadge` on every screen of a test round (start card `badge`, result `lines`, the game bar's `lead`), and the `TestersOnlyNotice` in place of the game wherever `mayEnter` says no, for the page and the API alike.
- **Delete**: an admin action for one test round and one for all test rounds of the game, both with `WHERE test` in the statement, so a round that is not a test round cannot be reached; ask for a confirmation, and test it with a real round in the same table.
- **Test**, at least: a test round absent from every public list and total; a plain member and a guest refused a test round by id; the delete leaving a real round untouched; the notice with `x-game-testers-only: true` at the sign-in for a member who is no tester, and the same from the season feed for a guest.
- **Backups** need nothing special: a test round is a row like any other, and a restore brings it back as it was.

## Before production

A game goes onto the real server only after a review and a rehearsal (Bingo's move onto the
website's VPS was decided on 2026-11-22). Every game has its `ops/install.sh` and
`docs/operator-guide.md` as "How we work" describes them (K86), and the rehearsal follows the guide
word for word. The worked example is Bingo Royale's, read from its `master` `2380ea7` and not copied:
[docs/concepts/prod-readiness.md](https://github.com/weudlll-cyber/seasonal-bingo-royale/blob/master/docs/concepts/prod-readiness.md)
(the review, one line per check with its evidence) and
[docs/GO-LIVE.md](https://github.com/weudlll-cyber/seasonal-bingo-royale/blob/master/docs/GO-LIVE.md)
(the move sheet). The kit has none of these; each game keeps its own.

| Step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Held by                                                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **The review**, one line per check with its evidence: secrets, dependencies, the production bundle, the HTTP answers (security headers, https only, cookies, error pages, rate limits), privacy, logs.                                                                                                                                                                                                                                                                                                   | gitleaks over all refs, `pnpm audit --prod`, osv-scanner, the bundle test and `curl` against a rehearsal server, all named in prod-readiness.md; the written review |
| **The game runs in Docker**, its database in a container, as on the website, Bingo and Mini Games (K76); Seasonal Cases moves to Docker before production.                                                                                                                                                                                                                                                                                                                                               | the game's `ops/compose.yml` and installer, rehearsed in the next row; review                                                                                       |
| **Installer, backup, restore and rollback** (the backup and restore are the kit's `ops/backup.sh`, K61) rehearsed against the real website installer on a throw-away server, in both modes (nginx and the website's own Caddy).                                                                                                                                                                                                                                                                          | the game's rehearsal (Bingo: `ops/test/real-site.sh nginx master` and `… caddy master`, GO-LIVE.md); prod-readiness.md §7 checks the operator guide against it      |
| **A load test** against a stated target of concurrent players, with pass criteria, before a release; the VPS's resource limits are set from its peaks. Bingo's target is 200 players and 50 spectators in one realtime match, with a headroom check at 400. Mini Games' gate is 500 players and 100 spectators, and 1 000: its 1 000 does not pass yet (acknowledgement p95 4.6 s against 300 ms; [docs/OPEN.md](https://github.com/weudlll-cyber/seasonal-mini-games/blob/master/docs/OPEN.md) item r). | Bingo's `docs/spec/12-testing-strategy.md` §5 (release gate) and its BACKLOG "GOLIVE-HARDENING"; Mini Games' `load/guessStorm.mjs` and its OPEN.md (r)              |
| **A security scan** of the production image: an image and lockfile scan (Trivy) and a DAST baseline (ZAP), findings triaged. Every project, the website included, calls the kit's reusable workflow, which reports only for now (K108). Before a game's first production it blocks on high and critical findings, never on lower ones (K113; [OPERATIONS.md](OPERATIONS.md)).                                                                                                                            | the project's call of `.github/workflows/scan.yml`; the written triage                                                                                              |
| **The privacy data list** (K107): the game's `docs/PRIVACY-DATA.md`, from [templates/PRIVACY-DATA.md](templates/PRIVACY-DATA.md), filled for every piece of personal data it keeps; its test calls `findPrivacyGaps`.                                                                                                                                                                                                                                                                                    | the game's test (`@seasonal/kit/testing`); a person checks the list against the tables, logs and backups                                                            |
| **Signed release images** (K109): the server pulls the image the release built and verifies its signature; it builds nothing itself. The image is public when the project's repository is public, private otherwise (K113).                                                                                                                                                                                                                                                                              | the project's call of `.github/workflows/release-image.yml`; the installer's `sk_image_verify` ([OPERATIONS.md](OPERATIONS.md))                                     |
| **A move sheet**: the exact commands and the expected output, what to check in the browser, and what to do if a step fails.                                                                                                                                                                                                                                                                                                                                                                              | GO-LIVE.md; the rehearsal checks its lines                                                                                                                          |

## Embedding in the website

A game runs standalone and, once embedded, under `/games/<slug>/` on the website's origin: the
website signs its members in, frames its chat, lists its open rounds and publishes the season.
How a game is added and what the two sides exchange is the website's to say, and is not copied
here:

- [ADDING-A-GAME.md](https://github.com/weudlll-cyber/seasonal-entertainment/blob/master/docs/ADDING-A-GAME.md):
  what a game provides, what changes in the website, what an admin and the installer do, and
  the checklist.
- [GAME-INTEGRATION.md](https://github.com/weudlll-cyber/seasonal-entertainment/blob/master/docs/GAME-INTEGRATION.md):
  the sign-in headers, the chat embed, the back link, the call slot and the season feed.
- [OPEN-ROUNDS.md](https://github.com/weudlll-cyber/seasonal-entertainment/blob/master/docs/OPEN-ROUNDS.md):
  the open-rounds page the website reads.

## Glossary

| Word                            | Meaning, and where it is defined                                                                                                                                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ST**                          | Seasonal Tokens, the project the website is for (website README); the website's seed media call its logo and intro "ST" (`server/seeds/chat-media/README.md`). The kit's font belongs to it ([fonts/README.md](../fonts/README.md)). |
| **The four seasons**            | Spring, Summer, Autumn and Winter: the four tokens, each with a colour the website owns (`--sk-color-spring` … `winter` in [tokens.css](../css/tokens.css), K3; the website's `docs/DESIGN.md`, "Token colours").                    |
| **Season**                      | The token with the highest current reward, in lower case (`spring` … `winter`) (website `docs/GAME-INTEGRATION.md`, "Season feed").                                                                                                  |
| **Season feed**                 | The website's public `GET /api/public/season`: `inSeason` and the `halvingDays`, read server to server through `seasonFeedReader` (website `docs/GAME-INTEGRATION.md` §6; K34).                                                      |
| **Website mode and standalone** | Two kinds of install: website (embedded in the website, players sign in with their website account) and standalone (the game's own accounts) (Bingo's `docs/PRIVACY-DATA.md`).                                                       |
| **Slug**                        | A game's short name in lower case, digits and single hyphens; it makes its path `/games/<slug>/` (website `docs/ADDING-A-GAME.md`).                                                                                                  |
| **Open rounds**                 | The optional page a game serves at `/games/<slug>/api/public/open-rounds`, which the website reads to list rounds open for sign-up (website `docs/OPEN-ROUNDS.md`; the kit's `openRoundsPage`).                                      |
| **The dock**                    | The chat under a game's screen: a strip on a desktop, a bar with a sheet on a phone (`DockedScreen`, [dock.css](../css/dock.css)).                                                                                                   |
| **The call slot**               | The place in the dock reserved for the website's call view (K6, K44; [call.css](../css/call.css)).                                                                                                                                   |
