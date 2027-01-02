# Handbook: how we build a Seasonal game

The one shared rule page for every Seasonal project: the kit, the games and the website (owner decision of
2026-12-22, K208). Only rules that apply to all projects and make sense are here. Each project's own
`CLAUDE.md` holds a pointer to this page and only its truly own rules. Each rule names where it is
enforced: a CI job (`.github/workflows/ci.yml`), a lint rule (`eslint.config.js`), a test, a git hook
(`lefthook.yml`) or a working rule (`CLAUDE.md`). A rule enforced only by a working rule is checked in review
(`docs/code-review-checklist.md`). How a game is embedded in the website is the website's own docs, linked in
the last section.

**Keeping it current.** Every kit release updates this handbook in the same PR where its parts or rules
change (K51, [RELEASING.md](RELEASING.md) step 1). Every rule names its check; where a test makes no sense,
the row says why and that review checks it (K52).

Tool manuals are not rules and live in [tools/](tools/): [sk-play](tools/sk-play.md) (the played match),
[sk-compare](tools/sk-compare.md) (before/after images of an adoption), [capture and compare](tools/capture-compare.md)
(pictures that can be compared), [the sweep in parts](tools/sweep.md) and
[a game with phases in real time](tools/phased-games.md).

## Working rules for every project (K269)

Owner order of 2026-12-27, for the kit, every game and the website, and the start of every new project. Each
project's own handbook and `CLAUDE.md` link to this section and do not copy it.

- **One branch per task**, a night chain included. A branch lives as long as its task. **One commit per piece**,
  pushed after each, and **one pull request** from the first push (a draft until the task is finished and
  checked). **Nothing is merged at night.** A piece that turns out wrong is reverted as its own commit, so the
  history shows the piece, the revert and the rework.
- **No patch on patch.** A fault is fixed at its cause: the old mechanism is replaced and removed, not
  kept beside a new one. Before a spot is changed, `git log -L` on it is read; a spot changed before is
  rebuilt. The simplest clean solution wins, not the smallest diff.
- **A game never works around the kit.** What a game needs from the kit and does not find, or finds wrong, goes
  to the kit as a measurement (the state, the window, the number), and the kit fixes it for every game
  ("Working principles", 1).
- **The repository's docs state today's facts.** No "was", no "until v…" in a rule; history stays in git, the
  changelog and `docs/archive/`.
- **The task file and the check list.** Each task is written to `.work/TASK.md` and read again after every piece
  and after any summary of the context. `.work/CHECK.md` has one line per piece and item, each built by a named
  command, with final statuses only (done with its evidence, or left open with its reason). Before the report
  the lines are counted and one fresh, read-only helper checks every line's evidence; the report is written
  from the check list.
- **Checks.** Between pieces only lint, typecheck and the unit tests of what changed. The expensive checks (the
  showcase, the sweep, the browsers) run once at the end, on GitHub, and never twice for the same state
  ("Check tiers").
- **Picture proofs** compare only the screens that show the changed parts, and are deterministic: a fixed
  clock, seeded randomness, fixtures for outside data (prices and the like) and the colour scheme set. A
  difference that comes and goes between two takes of the same state is a fault of the take, found before
  the picture is judged.
- **Security and dependency updates are always taken along:** a Renovate or advisory update that is open when a
  task starts is part of that task's branch or its own PR, never left for later.
- **The per-file line limit is a guide** (K267): a file that is clearer longer carries
  `/* eslint-disable max-lines -- <reason> */` as its first line, with a real reason.

Checked by review and by the project's pull request; a test cannot say how a session was run. The line limit is
checked by `tests/max-lines-reason.test.ts`.

## Working principles (K169)

The principles that every game, the kit and the website follow, on every topic (owner decision of
2026-12-10; the five of K169 are four rules since K208, the goal in numbers being part of the first). On 2026-12-08/09 each game solved the same need (fitting every window) on its own, every own
solution broke at another size, and fixes were piled on symptoms: it cost days.

1. **One solution for everyone, and the goal in numbers first.** A need that more than one project has is
   solved once, in the kit (or in the website, for the website's own things). No project builds its own
   workaround; a missing piece is reported as a "Kit finding", not built. A recurring topic first gets a
   number the owner sets (text at least 14 px; the docked strip 100 to 190 px; fits from 1024 x 600 up);
   everyone measures against it.
2. **Compute and look** (K171). Numbers say whether a rule holds; the kit proves it once, with seeded samples
   and the hard cases, and a project checks that it uses the solution. A person looking at the full-size
   picture says whether it makes sense; a green measurement never replaces that look.
3. **Cause before fix.** A finding is traced to its cause before anything changes; the same symptom is not
   patched in several places ("The working routine for faults").
4. **Done means frozen.** When the target is met and the owner has seen it, the topic is frozen: new wishes
   are collected, and only a defect is fixed.

Enforced by review (`docs/code-review-checklist.md`); a test cannot say whether a need was solved twice.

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

| Part                                                             | Shrinks or grows                 | Stops at                                                                                                                                                                                                                    |
| ---------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen fit (`--fit`, `src/fit.ts`)                               | down and up                      | 0.6 to 1.5; at 0.6 and still over, the screen scrolls as a whole (K168)                                                                                                                                                     |
| Scaled text (`--sk-fit-font-size-*`, `css/fit.css`)              | with the fit                     | never under 14 px (display 24 px), never past the next larger size                                                                                                                                                          |
| Rows, badges, targets (`css/fit.css`, badges `css/tokens.css`)   | floors                           | rows 22 px, badges 14 px, touch targets 44 px (24 px in a dense list)                                                                                                                                                       |
| Game bar, phase strip, app header (`--sk-bar-scale`)             | up only                          | 1 to 1.5                                                                                                                                                                                                                    |
| App header's steps and items (`useHeaderFold`)                   | give way                         | step badges: all, the first, none (still read out), then the Menu; the brand never under its longest word                                                                                                                   |
| Phone game bar and back link (`css/bar.css`, `shell.css`)        | words give way                   | the words are not shown (still read out); the buttons stay 44 px                                                                                                                                                            |
| Phase strip's parts (`css/bar.css`)                              | wrap                             | a part never under its own words; a second row                                                                                                                                                                              |
| Docked chat strip (`--sk-dock-strip-height`, K159)               | a game's choice                  | 100 to 190 px                                                                                                                                                                                                               |
| Call slot (`src/callSlot.ts`)                                    | fixed forms                      | 338 x 190, 267 x 100, a 48 px column or bar, 16:9 on a phone; hidden without a call                                                                                                                                         |
| Phone's open chat on a short window (`css/dock.css`)             | shrinks                          | its head, a gap and one line of a message                                                                                                                                                                                   |
| "More below" (`css/scroll-box.css`, K170, overlay since v0.67.0) | drawn over the box's edge        | the words whole on their fade over the last 1.375rem, or not drawn (bottom edge out of view, or no anchor positioning)                                                                                                      |
| A list box (`src/leastRows.ts`, K213)                            | rows past the least rows         | the least rows (a result's three placings) always whole; below them whatever fits, a half row under the sign allowed                                                                                                        |
| Result's placings and reveal (K138)                              | the reveal gives way first       | header and 3 rows whole; the reveal at least 4rem; then the result scrolls                                                                                                                                                  |
| Result headline (`css/frames.css`)                               | shrinks with the fit             | 14 px; always whole, as many lines as its words take                                                                                                                                                                        |
| Start card (`css/frames-start.css`)                              | with the fit and the window      | icon at least 2.5rem, title at least 16 px                                                                                                                                                                                  |
| A box that scrolls (`css/scroll-box.css`)                        | the game's layout                | one row and its "More below" strip (44 px), where the box has no `min-height` of its own (or 0)                                                                                                                             |
| Glossy ball (`css/ball.css`)                                     | with the fit                     | 1.5rem (24 px), the phone's small ball                                                                                                                                                                                      |
| Phone's open chat on a tall window (`css/dock.css`)              | shrinks above a keyboard         | its head, a gap and one line of a message                                                                                                                                                                                   |
| Closed chat bar's newest line (`css/dock.css`)                   | ellipsis                         | 6em, or 60 % of the bar where that is less                                                                                                                                                                                  |
| Action button (`ActionButton`, K263)                             | with its label                   | 44 px high, as wide as its label; its message under it wraps, never under 14 px                                                                                                                                             |
| Confirmation (`ConfirmButton`, `useConfirm`, K263)               | the question wraps               | the question line and two 44 px buttons; on a phone the buttons under the question                                                                                                                                          |
| Messages (`FieldMessage`, `ActionMessage`, K263)                 | wrap                             | one line of the small text (never under 14 px); a longer sentence takes more lines                                                                                                                                          |
| Banner (`Banner`, K263)                                          | with its place                   | the full width of its place and 44 px high; the sentence wraps before the buttons                                                                                                                                           |
| Load state (`LoadState`, K263)                                   | wraps                            | one line; 44 px high with its retry button                                                                                                                                                                                  |
| Crash screen (`CrashScreen`, `CrashBoundary`, K299)              | the window; grows past it        | the window high (100dvh) and wide, the heading, the sentence and one 44 px Reload button; taller than the window at a large font, the page scrolls                                                                          |
| Help button (`HelpButton`, K263)                                 | fixed                            | 44 x 44 px, in one place: the header's controls before the theme toggle, the game bar's last button                                                                                                                         |
| Help panel (`HelpPanel`, K263)                                   | fills the overlay layer          | at least the docked screen's play area (the whole screen above the strip on a phone); its body scrolls inside                                                                                                               |
| Panel (`Panel`, K322)                                            | with its slot; its body scrolls  | the head line and three lines of body (a list: its least rows), a foot held; a slot lower than that makes the panel overflow it, never the foot lie over the body                                                           |
| Ranking (`Ranking`, K323)                                        | with its slot; it scrolls inside | its least rows (3, or the project's) and, in the table form, the head line; one row is 36 px, on a fitted game screen as low as 24 px (K374); with `scroll={false}` every row, in the page's own scroll                     |
| Podium (`Podium`, K324)                                          | with its content                 | the steps form: three steps with the longest name wrapped whole, the first as high as 4 rem times `--fit` (4 rem on a plain page); below 24 rem of its own width the rows form, 3 rows of 36 px (24 px at the lowest, K374) |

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
   and Mini Games do (K76): a `Dockerfile`, the game's own `ops/compose.yml` and the database in a container, from
   Mini Games while Cases has none.
5. **One first PR** carries the skeleton; it merges when every required check is green and the
   owner has approved. Cases' `pnpm verify` (format check, lint, typecheck, test and the kit's
   version check) is the one command that must pass before every report.

| Rule                                               | Held by                                                                                                                                                   |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The settings of step 1 are on GitHub.              | The repository's settings, read back in [RELEASING.md](RELEASING.md); review: a test cannot read them from the repository's files                         |
| The skeleton's files of step 2 are the template's. | The first PR's CI (`verify`, `osv-scanner`, `gitleaks`, `docs`, `analyze` in the kit; the template's `ci.yml` in a game); review for which file is needed |

**The stack** is pinned in the games' own files, never copied here (it changes with every Renovate PR):
TypeScript and ES modules (root `package.json`, `tsconfig.base.json`); React and Vite (`apps/web/package.json`);
Fastify, Socket.IO and zod (`apps/server/package.json`); PostgreSQL 17 by image digest (each game's `ops/compose.yml`);
pnpm (`packageManager`); Node 22 (`engines.node`, `.nvmrc`, the image); Vitest, Playwright, ESLint, Prettier
and lefthook (root `devDependencies`). The website is a different stack (JavaScript, npm), pinned in its own
`package.json`; a game does not copy it.

## How we work

- **The owner decides.** A decision is written down as a dated fact, never as a quote, in the repository's
  `docs/DECISIONS.md`, in the commit of the work it governs; settled ones move to `docs/archive/` (K215).
  One DECISIONS file per repository.
- **Language.** Everything in a repository is English: code, comments, commit messages, docs. Every game
  speaks English to its players (K53). Review only.
- **Licence.** Every game is AGPL-3.0-or-later (K54): a `LICENSE` file and `"license"` in `package.json`.
  The Luxora Grotesk font is the one exception, shipped under the owner's approval (K8). Review only.
- **Branches and merges** (K211). `master` is protected: changes come by pull request, as a merge commit,
  when every required check is green and the owner has approved (branch protection, K13, K19; settings in
  [RELEASING.md](RELEASING.md)). All working states are merged to `master` now and regularly: a branch lives
  as long as one task, is merged when the task is finished and checked, and is deleted on origin and locally
  after the merge (`delete_branch_on_merge`, K24). The server changes only when the owner runs his update; he
  tests `master`. Every commit is pushed.
- **CI** runs on push only for `master` and on `pull_request` against `master`; a work branch has a draft PR
  from its first push, so each push is checked once. Schedules and `workflow_dispatch` stay allowed (K80;
  `ci.yml`, `tests/workflows.test.ts`).
- **After a merge**, CI on the merge commit is checked (`gh run list --branch master`) before the next merge
  and before the report; if it is red, `master` is fixed first, on a new branch (RELEASING step 6).
- **Never** force-push, reset published history or amend a pushed commit (branch protection; the command
  guard in the kit's `CLAUDE.md`).
- **Other repositories are read-only** from a session: read with `git fetch` and `git show origin/<branch>:<path>`;
  something that looks wrong there is reported, not changed.
- **Screenshots** are never committed and never pile up: each run deletes the last run's first (`.gitignore`;
  the showcase's global setup, K16).
- **Install and operator guide** (K86): see "Before production".
- **Backups** on the owner's PC follow one standard (K133): [OPERATIONS.md](OPERATIONS.md#backups-on-the-owners-pc-since-v0450-k133).
- **Reports are short** (K150): the commits, the CI run and its result, what was checked, the open questions;
  what was removed, reused and noticed but left alone, one short list each; a per-file line table only for
  files that grew by more than 30 lines or crossed 300.
- **Commands.** One command per tool call where the project's command guard says so; read-only commands
  (git status, log, diff, show, grep, ls, cat, rg, wc and similar) may be chained, anything that changes
  state stays one command (K214).

## The working routine for faults (K182)

Owner decision of 2026-12-14, for the kit and every game.

- A fault found during the work is fixed right away, not reported. A report comes only when no known
  fault is left. A cosmetic fault is a fault and is fixed too.
- When a fault appears, first check whether the last change caused it. If so, that change is reworked
  so that the old fault stays fixed and the new one is gone. Never a patch on top (K175: a repair must not
  create a new fault; a NEW finding of a played match is traced to its commit and line).
- Before a spot is repaired, its git history is read. A spot repaired more than once is reworked at
  its cause.
- After each change, a small test of exactly what changed ("How we check"). One larger test comes at the
  end, only when every small test passes.
- A matter for the owner (a change of how screens look at rest, or whether something is meant) does
  not stop the work: that item stays as it is, everything else is finished, and the report ends with
  it as a question, with its picture and a proposal.
- The kit has no solution for a single game. Every fix is general, so the fault is gone in every game
  that uses the part. Where a game uses a kit part wrongly, that goes on the game's list in the
  report, not into kit code.
- The owner's windows are 1280x630@1.5, 1279x663@1.5 and 390x844. Every other rule names these three
  and no others.

Checked by review; a test cannot say in which order a session worked.

### The nightly runs (K186)

Owner decision of 2026-12-15, for the kit and every game.

- **Nightly runs always check the current state.** Every nightly workflow runs on `master` with the kit
  version `master` uses. When the kit version changes, a workflow that names a kit version
  (`uses: weudlll-cyber/seasonal-kit/.github/workflows/<name>.yml@<tag>`) moves to it in the same change;
  Renovate keeps such pins current as well (`renovate.json`, its regex manager).
- **Every order starts with the last nightly runs** (`gh run list --event schedule`, per workflow).
  Anything red, and every finding a nightly run lists, goes on the order's fault list and is fixed under
  the routine above, not reported apart. A run that could not run at all (install, timeout, runner) is an
  obstacle and is removed.

Checked by `tests/renovate.test.ts` (the pins) and by review (the order of work). What runs nightly is
"Check tiers", tier 3.

### Checking a release in the real games (K201)

Owner decision of 2026-12-18, applied from v0.66.5; the owner's windows are the three above.

Before a release that changes a screen, the kit checks it in Bingo, Mini Games, Cases and the website.

1. **Reproduce first.** A reported fault is fixed only after the kit saw it in that exact state (screen,
   mode, players, window) in a scratch clone on the game's current working branch. If it cannot be
   reproduced, ask for the state; never conclude "nothing to do" from another one.
2. **Pictures.** Put the new kit build into the scratch clones and make the review pictures for each
   screen that uses a changed kit part, at the three windows only. Open every picture at full size. A shared
   part is checked in every repository that uses it (found by search); a repository that uses none has no
   picture, and DELIVERY says so.
3. **A table of fit scales** per screen, window and kit version (K207, `measures.json`). A scale lower than
   the last release's is a fault to fix or to explain with the height used against the room. A scale can
   differ between runs of the same kit (a game's tie order changes a list's least height), so a differing
   screen is repeated at least three times on both builds before the change is blamed.
4. **Write nothing into the games:** scratch clones only, no `.env`, no development database (a scratch
   PostgreSQL in Docker on a free port, or the game's own in-memory server). No played match, no long run.
5. **A fault of the kit is fixed before the release;** a fault of a game goes into DELIVERY as a note.
6. **DELIVERY says per repository:** "checked in <repo> at <branch> <commit>: screens …, no fault". Then
   clones and pictures are deleted. A game adopts on that statement; when its task opens a working branch,
   it names it in its HOW-TO-CHECK in the first commit and sets `master` again in the last.

Checked by review; a test cannot say what was cloned.

## How we check

The one working rule for checking, for every Seasonal project (owner decisions of 2026-11-06, 2026-11-23,
2026-11-25 (K82), 2026-12-14 (K182) and 2026-12-22 (K212)). A game copies nothing of it: its `CLAUDE.md`
points here. Check what you changed, look at it, and do not repeat a check on an unchanged tree. "Done" for a
piece means built, pushed and quick-checked.

1. Read `docs/HOW-TO-CHECK.md` (the repository's sheet of commands, K156) before the first check. What you had
   to search or guess goes into it in the same commit; a sheet that does not answer is a defect of the sheet.
2. A fault found is fixed at once, a cosmetic one too. If your last change caused it, rework that change;
   never a patch on top. A spot repaired before is reworked at its cause.
3. After each change: unit tests of the touched files (dot reporter), lint, typecheck, and the changed part
   on one screen. A browser spec only if the change touches what it checks: one spec, one browser.
4. Before a task's first push, and after a red security job: `pnpm audit --audit-level high` (`npm audit
--audit-level=high` in an npm project), development dependencies included; what it reports is fixed in the
   same push (K132). It is not a hook.
5. The draft PR exists from the first push and CI runs the full checks there. Do not wait for CI between
   pieces; look once at the end and before a merge, with one blocking command (`gh pr checks <n> --watch`).
   Never re-run a check on an unchanged tree. A flaky test is fixed at its cause the first time it flakes.
6. Once, at the end, when every small check passes: the screens you changed at 1280x630@1.5, 1279x663@1.5 and
   390x844, every picture opened at full size by the author. A played match only where the change can have
   altered what the match shows (K212, below); no sweep, no other sizes or browsers: the nightly runs do those.
7. Start every task with the last nightly runs (`gh run list --event schedule`). Red runs and their findings
   go on the fault list.
8. Merge when CI is green and no known fault is left at the three windows. Then check CI on the merge commit.
9. A fault in the kit is reported with screen, window, branch and commit; build nothing around it.
10. Long logs (an install, a delivery proof, CI job logs) go to a git-ignored folder (`logs/`) and only the
    failing part is read.

### Under the website's policy (since v0.64.6, K192)

The website answers with `style-src 'self'`: a style attribute, written in markup or by script, and a style
element are refused. Kit code writes styles through the CSSOM (`el.style.setProperty`, `el.style.cssText`) or a
constructed stylesheet, never `setAttribute('style', …)`. Every showcase and browser spec takes `test` from
`showcase/csp.ts`: the built showcase and a spec's own page run under the policy, and a violation fails the test
(`tests/inline-style.test.ts` keeps both).

### The way games use it (since v0.65.0, K194)

- A release's DELIVERY section starts with whether anything visible changes and which screens a game must look
  at when adopting ("nothing visible" when so). The file ships in the package
  (`node_modules/@seasonal/kit/docs/DELIVERY.md`), so a game finds each release's steps beside the code it
  installed.
- The kit tests the way games use it: under `style-src 'self'`, in Firefox and WebKit, at a large root font,
  with a game's own content in kit parts.
- Comparisons after a change use fixed, hardest test data. The nightly runs add one random case per game a
  night; a case they find goes into the fixed data, which stays small; a nightly run stays within about one
  hour.
- A game that needs something the kit lacks reports it before building it.

### Moving to a new kit round or tag: the re-pin (owner decision of 2026-12-30, K314)

For every project (the website asked; Seasonal Bingo Royale, Seasonal Cases and Seasonal Mini Games have the same in their own
docs). A project that moves to a new kit round or tag needs three things, and no more:

1. **The re-pin itself:** the new tag in `package.json` and the lockfile, the integrity read from the tarball of that
   tag (`npm view` or the tarball's own hash), never typed or copied from memory, and the project's install without
   scripts.
2. **CI,** as on any change.
3. **The checks of what the round touched:** the release's DELIVERY section says which screens and parts changed
   and what a game must look at ("nothing visible" when so); the project checks those and only those.

No Sweep, no played match and no Browsers run is started for a re-pin, unless the round touched what that check
looks at: the Sweep what the kit's parts measure (fit, probes, floors, contrast, the axe rules), a played match
what a match shows, Browsers what differs between Chromium, Firefox and WebKit. The nightly runs of each project
see the rest. A project's own sheet may say more about its own screens, and never less than this.

### A played match (K171, amended K212)

A played match is a demo match watched all the way through and looked at: lobby to final result, in every role,
at the three windows, animations on. It is needed only where the change can have altered what the match shows
(owner decision of 2026-12-22, K212, in line with K182 and K201); a docs-only change, or one that cannot alter
a screen, needs none, and the report says why. Then it forces the hard cases (every seat taken, the longest
names, the viewer's own row last), the probe follows the whole match, every picture is looked at at full size,
and only the last run's pictures are kept. Every run is compared with the previous run of the same game and
branch (`SK_PLAY_AGAINST` names another branch, `SK_PLAY_BY=family` matches by finding family, K316); a NEW finding
is traced to its commit and reworked (K175). The tool, its commands, windows and cost
are in [tools/sk-play.md](tools/sk-play.md). The nightly call reports what the match shows and never fails for it, but it
fails for a run without a result, and its page says which of three it was: the start command failed, the play command
failed before the match was over, or the match wrote no report (K317: a run without a result is looked into first).

### Pictures that can be compared: `capture` and `compare` (since test tools step 2, K270)

A picture proof compares the screens that show the changed parts, and a difference that comes and goes between two
takes of one state is a fault of the take, not of the change ("Working rules for every project"). A project takes
its pictures with `capture` and sets them against each other with `compare`; the manual is
[tools/capture-compare.md](tools/capture-compare.md).

- **Declare once:** the project's screens in one list (`SweepScreen`, with `openEmbedded` where the game is also
  shown in the website's frame), its sizes, a fixture for every outside datum (prices, member lists), and a map
  from source files to the screens that show them, kept next to the list. A screen opens by address.
- **One Playwright project takes the pictures**, launched with `RASTER_ARGS`, in one spec that calls `capture` into
  a folder the run names. Both colour schemes, alone and embedded, the clock, the seed and the scheme are the tool's
  defaults.
- **On a branch:** take only the screens the map names for `git diff --name-only <base>` (a file in no entry takes
  every screen and is printed so the map is completed), take `master` the same way, and
  `sk-compare takes master=<folder> branch=<folder> --out <folder>`. The verdict lists every difference with its
  screen, size, scheme and pixel count; the author opens each changed image at full size. A screen that is not
  comparable is a fault of the take and is fixed there.
- **At night:** `--night <the last verdict's folder>` says what is NEW, GONE and STAYED against the night before.
- **The kit proves it** by taking its own showcase twice into two folders (identical, no difference) and by a
  one-line CSS change that `compare` finds on the screens the map names and on no other.

#### Looking at the differing pictures: the review (since v0.70.2, K379)

A run with hundreds of differing pictures cannot be opened one by one, and "not all pictures opened" is no
report. `sk-compare takes` therefore also writes a review:

- **Groups.** The differing pictures of one branch are put into groups of the same change: the same screen, the same
  part of it (the smallest marked part under the changed region: a `data-testid`, `data-sk-part` or
  `data-sk-block`, which `capture` writes into `take.json` with its box; without marks the region's band, `band:top`,
  `band:middle`, `band:bottom`, or `whole`) and the same kind of difference (`size`, `tone`, `shift`, `shape`),
  across every window, theme, root font and mode. A picture that fits no group is a group of one.
- **Sheets.** Every group has one sheet, `sheets/<id>.png`: the master's and the branch's piece of every picture
  side by side, cut to the changed region, a bar at the cell's edge (white light, black dark, cyan embedded), in the
  order `review.md` lists (largest window first). The largest window and the narrowest phone window are also named
  at full size. The phone windows are part of every group; a group that lacks one says so by its list.
- **The file.** `review.json` and `review.md` list every group: id, screen, part, kind, count of pictures, sheet, and
  an empty verdict. The verdict is "the kit's look", "wanted change" or "fault", with one line why
  (`sk-review set <folder> <id> <verdict> "<why>"`).
- **The check.** `sk-review check <folder>` fails while a group has no verdict or no line why, for a "fault", and
  where the review's group count is not the run's (`verdict.json` carries the run's). A report says "pictures
  reviewed" only when it passes; a workflow job can call it.
- **How to look.** The review is done by fresh helpers, not by the author: each takes a share of the groups, opens the
  sheets (and the full-size pictures of a group whose sheet is not enough), and returns a verdict and a line for
  every group. The author fixes the faults, runs the compare again and carries the earlier verdicts over
  (`sk-review carry <earlier folder> <folder>`): a group whose pictures did not change keeps its verdict, and only the
  groups that changed are looked at again.

Minimum space: none; a take has no layout of its own. Checked by `src/testing/capture*.test.ts`,
`compareTakes*.test.ts` and the browser specs `showcase/capture*.spec.ts`.

### The screen bench (since the night chain of 2026-12-30, K308)

The owner's speed aim of 2026-12-29: a screen is drawn from a recorded state, not reached by playing a match. This is
the format, the renderer, the proof on the kit's own showcase and (K319, BACKLOG 317) the game recorder: a game's played
match leaves a recording of each of its screens that the bench can draw later.

- **A recording** is a JSON file, `{ "version": 1, "screen": "<name>", "props": {…}, "state": {…} }`: what the screen is
  given and what the stores it reads hold, nothing else. Versioned: a reader refuses a version it does not read and
  says which. No secret and no real name: a key named like a password, a token, a cookie, a session or an e-mail, an
  e-mail address, an address with a password in it and a long token-like string are refused by path, never printed; a
  player is a stand-in ("Player 1"), which the recorder of a game writes and the file's check cannot tell.
  `src/testing/recording.ts` (`parseRecording`, exported from `@seasonal/kit/testing`).
- **The renderer** is the showcase screen `?screen=bench&recording=<name>[&font=<px>]`: it reads
  `showcase/recordings/<name>.json` (bundled with the page: no request, no timer, no polling), checks it, and mounts the
  screen the recording names (`showcase/bench/benchScreens.tsx`) with its props. The window and the pixel ratio are the
  page's, so `capture` gives them with its sizes (`{ width, height, scale }`); `font` sets the root font as the
  browser's own setting does. A recording that cannot be drawn shows one line saying why (`data-sk-bench-error`).
- **A shot of it** is `capture(page, [screen(name, '/?screen=bench&recording=<name>')], { out, sizes })`: the same tool
  and the same files as any screen (K270). A size is named with its ratio where it is not 1 (`1280x630@1.5`), so one
  window at six ratios is six files.
- **Proven** on two kit screens: the docked list with a held own row (`held-list`, `?screen=dock-foot&held=1`) and the
  docked column with a list reaching below it (`dock-column`, `?screen=dock-foot`). `showcase/bench.spec.ts` takes the
  live screen and the screen drawn from the checked-in recording with `capture` at 1280 x 630 at the six scales (1,
  1.25, 1.5, 2, 2.5 and 2.625) in light, and at 1.5 in dark, and reads that the two pictures of each are the same bytes;
  at a root font of 20 px one picture of each is compared with the live screen's. The live screens take their numbers
  from the same defaults the recordings hold (`showcase/bench/benchDefaults.ts`; a unit test reads that they agree), so a
  recording is the live screen and not a near copy.
- **A screen is added** when its component takes its numbers as props, a recording of it is checked in, and the spec
  compares its picture with the live screen's. A recorded state that the screen reads from a store goes in `state`.
- **The game recorder (K319).** A game registers its screens with `playMatch` and its played match writes the recordings:
  `playMatch(browser, script, { screens })`, where `screens` is `{ screens: { <name>: <reader> }, names }`. A reader is
  `(page) => Promise<{ props, state? } | undefined>`: it asks the page for what the screen needs to render, its props and
  the state of the stores it reads (JSON only), or `undefined` where the screen is not shown now. `names` returns the
  real names of the people the page shows, in a fixed order. At the lobby and at every change of phase, and at no other
  time (no timer, no polling), the recorder reads each screen, replaces each name with "Player N" in the order the names are
  met (whole words, the same name the same stand-in in every recording of the run), checks the result as the bench does
  (a secret or an address is refused by path, never printed, and nothing of it is written; the run then throws once its
  reports are written) and writes `recordings/<screen>@<window>-<hash>.json` into the run's folder
  (`playOutFolder`), next to the pictures, one file for each content of a screen in a window. `play.yml` uploads the whole
  folder, so the recordings go with the pictures. A game that registers no screens records nothing. A key of the game's
  own that the check takes for a secret by its name or its value but that is none (a `secret` that names a game mode, a
  `commitment` that is a public hash) is named in the registration, `notSecret: [{ key, reason }]` (K353): the exact key
  and a reason that says why, both required; only that key's own name and the string it holds are passed, what is inside
  it and every other key are checked as before. A field that is real and secret but that a screen shows (a seed and a commitment
  hash on a verify or proof card, a result's `secret`) is named as `standIn: [{ key, reason }]` (K376): every string and number
  under that exact key, wherever it stands, is replaced before anything is checked or written by a stand-in of the same
  shape (the same length; hex stays hex in its case; digits, letters and their case stay; a number keeps its digit count),
  made from the order the values are met and the key, never from the value; the same value is the same stand-in in every
  recording of the run. So the screen can be recorded and drawn by the bench, and the written file holds no real value. Every
  key that is not named is checked as before, and a secret under it is still refused by path.
- **The game's mounts.** The kit cannot import game code, so the bench draws a game's screen through one function the game
  exports for it: a `ScreenMount`, `(recording) => <the screen element>`, one for each screen name it records
  (`{ result: (r) => <Result {...r.props} /> }`, the type is exported from `@seasonal/kit/testing`). The game's bench page
  reads a recording, `parseRecording`s it, and mounts `mounts[recording.screen]` with the page's window and pixel ratio, as
  `showcase/bench/BenchScreen.tsx` does for the kit's own.
- **A game's mount draws into the frame live has (K358).** Two games' benches drew a screen differently from live
  (Cases: the stage 271.8 px high at first and 323.8 after, `--sk-bar-bottom` 161 for 109, a spot 5 px off; Bingo: the
  emblem at 1279 x 663 at 1.5) because the bench mounted the screen before its frame had its sizes. The sizes of a bar
  and a dock are measured by the kit's machinery in the page, never read from a recording, so the rule is the game's
  mount: (1) the bench page mounts the same frame components live mounts (the bar, the dock, the fitted box), never a
  stand-in box with fixed sizes, and the screen inside them in the same render, so no second render adds the bar after the
  screen has measured; (2) a recording holds the screen's props and stores and no size; (3) a picture is taken through
  `capture` (`settle` waits for the fit's mark `data-sk-fit-pending` to leave, and for a late start). A difference that
  remains between live and bench at one window after this is a kit finding: send both pictures and the two
  `--sk-bar-bottom` values, so the kit can write a spec that fails before its fix (OPEN 358).
- **A game adopts it** with a few lines it copies (the fixture game's, `showcase/bench/fixtureRecorder.ts`):

  ```ts
  const reader =
    (screen: string): ScreenReader =>
    (page) =>
      page.evaluate((name) => window.__game?.read(name), screen); // the game's page offers read(screen) and names()
  export const SCREENS: ScreenRecorder = {
    screens: { lobby: reader('lobby'), result: reader('result') },
    names: (page) => page.evaluate(() => window.__game?.names() ?? []),
  };
  // in the play spec: await playMatch(browser, script, { screens: SCREENS });
  ```

  The page's `read(screen)` returns the screen's props and the store's state; the game's own screen components take their
  numbers as props, so the live screen and the one the bench draws from the recording are the same component.

- **Proven** on the fixture game (`?screen=fixture-game`, `showcase/bench/fixtureGame.tsx`): `showcase/benchRecorder.spec.ts`
  plays a match on it with the recorder registered, reads that `recordings/` holds one file for each of its two screens (the
  final shows the round's screen unchanged: no third file), no real name and two stand-ins, then draws each recording with
  the bench and reads that `capture` at the six scales gives the live screen's bytes; a match that registers no screens
  writes no `recordings/`.

Minimum space: none; the bench draws what the screen it draws has. Checked by `tests/bench-recording.test.ts`
and `showcase/bench.spec.ts`.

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
- A game that needs the folder a run writes into (a spec that reads the report) asks the kit:
  `playOutFolder({ out, config })` from `@seasonal/kit/testing` returns the absolute folder `playMatch`
  uses (`out`, else `SK_PLAY_OUT`, else the `folder` entry). No game mirrors the rule (K315).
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

The single source for what runs where (owner decisions of 2026-11-23, 2026-11-26, 2026-12-06 and 2026-12-22;
the website runs the same, `seasonal-entertainment` `e6792a1`).

1. **On your PC, per change:** lint and format of the touched files, typecheck, fast tests of the touched
   packages (dot reporter), and one browser spec in one browser only if it checks what changed. The audit of
   "How we check" 4 before a task's first push. Never the full `verify`, the whole browser suite, the
   showcase or full coverage, unless a red GitHub run cannot be explained by its log.
2. **On GitHub, per pull request:** the full `verify` and the browser specs of what changed (the kit's own
   showcase stays on every pull request, K113). The image build and scan run only when a Dockerfile, a compose
   file or a lockfile changed. A **docs-only change** (Markdown at the root, `docs/**`, `reports/**`,
   `.github/**/*.md`; never Markdown the app reads at runtime, and in the kit never a template or a doc a test
   reads) runs only a docs job with the format check of the changed files and gitleaks; the other jobs report
   as skipped, which satisfies a required check. The change detection **fails closed**: if it cannot tell,
   every job runs. CI cancels a run that a newer push to the same work branch replaced (`ci.yml`
   `concurrency`, not on `master`). Both rules come from the kit's `.github/workflows/changes.yml`
   (outputs `docs_only`, `image`, `files`; inputs `docs`, `not-docs`, `image`, `base`).
3. **Nightly on master:** a game's whole browser suite in every supported browser (K106), the image build and
   scan, knip (`docs/templates/knip.yml`, K151), the static checks (`docs/templates/static.yml`: zizmor,
   actionlint, jscpd, Semgrep, dependency-cruiser; report only, never on a pull request, K165) and the layout
   sweep. The kit's own nightly: CI's schedule (the season check and every job), the sweep and the fit's
   guarantee, the static checks and the stock of the five code-quality gates (`quality-stock.yml`, K272), the Firefox and WebKit showcase (`browsers.yml`), CodeQL weekly. The
   kit has no game, so no played match there. Each runs with the kit version `master` uses.
4. **Before any production release:** everything, including the last night's sweep of the release commit, the
   before/after images ([tools/sk-compare.md](tools/sk-compare.md)) and ZAP (`scan.yml`).

**The bench rule** (owner decision of 2027-01-01, K366). A change to a screen's look is proven with the bench against
the baseline (the screen bench, "The screen bench"). The played match, the sweep and the browser runs (`browsers.yml`)
run **once at the end of a rebuild**, or when the flow, the server or the content of a recording changes; never per piece.

**The CI jobs and their time limits** (owner decision of 2026-12-30, K306). A job's `timeout-minutes` is a guard
against a hung job, about twice the job's measured time. **A job that comes near its limit is split, not re-run and not
given a higher limit:** a re-run only hides a job that has grown past its guard, and a higher limit makes the guard
useless. The browser suite is split in a matrix of three, the spec files dealt by what they weigh (`scripts/showcase-shard.mjs`,
K311: Playwright's own `--shard` deals the tests in order by count, and the shards took 4.6, 10.7 and 9.3 minutes because
a test of one file takes 7 s and one of another half a second; the weights in `scripts/showcase-weights.json` are the seconds
the files' tests took in CI, a file it does not name weighs 3 s, and `node scripts/showcase-shard.mjs weigh <report.json>`
prints them from a `--reporter=json` report, to be pasted in when the specs have changed much); one more job named as the branch protection's required check
(`showcase` in the kit) needs the shards and fails unless all passed (`always()`, so a failed or cancelled shard turns it
red and a docs-only change still skips it), so the protection sees one name and a rename of a shard breaks nothing. A job that installs a Playwright browser restores it from a cache keyed on the Playwright version first (`.github/actions/playwright-cache`, K312) and gives the install step its own `timeout-minutes: 3`, so a slow or hung install fails by itself and names itself, and the job's own limit measures its tests. A game
copies the pattern with its own job name. A job above two thirds of its limit is named in the report with its numbers.

**The pre-commit hook** (owner order of 2026-12-30, K307). It checks only what is staged, and its checks run side by
side, so a commit costs the slowest check and not their sum. Prettier writes first and re-stages what it rewrote
(`stage_fixed`); then one parallel group runs ESLint on the staged `*.{ts,tsx,js,mjs}`, stylelint when a `.css` file
is staged (the gate's rule: only findings the commit adds, against the last commit, never the stock a file has:
`scripts/stylelint-staged.mjs` runs `sk-gate stylelint --base` on a throw-away checkout of the last commit's folders),
the unit tests that import a staged file (`vitest related --run`, no coverage, a 60 s test timeout), and gitleaks over
the staged changes. The typecheck of the whole project, every test and the browser suite stay in CI and in
`pnpm verify`: a typed program is the whole project, so the typecheck cannot be split by file (measured on the kit's
PC: `tsc --noEmit` 92 s, ESLint's typed start-up for one file 81 to 88 s, the same for one file or six), and the typed
rules (a floating promise, an unsafe assignment) run in CI (`pnpm lint` in the job `verify`), not in the hook (K310): the
hook's lint is the fast one, `SK_FAST_LINT=1` (the lint job's `env:`), which leaves out `strictTypeChecked` and the
project service and keeps every rule that reads one file's syntax (the size limits, complexity, no default export,
unused names, `strict`). The type checker is the cost: ESLint for one file took 34 s typed and 10 s fast on the kit's PC
(41 to 86 s on a loaded one), and `eslint-plugin-sonarjs`, which only the gate uses, took 10 s to import, so the config
imports it where the gate asks for it. Measured on a one-file change on the same PC, the whole hook: 59.7 s before this
change (format 3 s, then the group: typed lint, related unit tests 20 s, gitleaks 12 s), 31.4 s and 30.1 s after (the
related unit tests are now the slowest check; before K307 the hook took 110 s on a loaded PC). **A game copies it:** its
`lefthook.yml` is the kit's with the game's own commands (`jobs:` with a `format` job and one `group` with
`parallel: true`), the stylelint job calls `sk-gate stylelint --base` on a checkout of the last commit if the game has
the gate, its lint job lints the staged files without the rules that need the type checker (an environment variable its
`eslint.config.js` reads, as the kit's does) and leaves the typed run to CI, and a game that has no typed lint keeps
ESLint on the staged files only. No game is changed with the kit's.

**Sabotage proofs** (break the behaviour once, see the test go red, restore) only for tests of sign-in and
sessions, 2FA and recovery, roles and rights, encryption, CSRF/Origin/proxy trust, and deletion and personal
data. Coverage stays at 95 % of lines, branches and functions. Mutation testing is a manual GitHub workflow of the kit
(`mutation.yml`, K237), not a check.

**A game's `ci.yml`** calls the detection first and gates its jobs on it:

```yaml
jobs:
  changes:
    uses: weudlll-cyber/seasonal-kit/.github/workflows/changes.yml@v0.70.2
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

Owner decision of 2026-12-09, for every game and the kit: **every repository keeps `docs/HOW-TO-CHECK.md`**: the
exact, copyable command for every check and helper the repository uses, one per line, no chaining, each with
when to use it, what it touches (database, port), its rough duration and where its output goes. It holds
commands only. A game's sheet also has the played match's command, windows and roles and where the last run's
pictures are. A session reads it before the first check of every task; what had to be searched, guessed or
retried is written into it in the same commit. Every doc reference in `CLAUDE.md` points to a file that
exists. The kit's own sheet is [HOW-TO-CHECK.md](HOW-TO-CHECK.md).

### Where a check may look and write (K125)

1. A change that only matters on the server (a database health check over TCP, an ops script) is made with the
   game's move to the server and rehearsed there on a fresh install, not alone.
2. Tests, sweeps and measurements never write the owner's development database. They use their own database or
   schema, created fresh and dropped at the end. A game names its own database names in one line.
3. Browser journeys use fixed seeds and handle every outcome chance can give. A test that fails on a lucky
   outcome is a defect of the test; it is fixed, not re-run.
4. A part that exists only in website mode (back link, step badges, header, call slot) is looked at in the local
   website preview before a merge (OPERATIONS.md "The local website-mode preview"). The real call is tested on
   the website only.
5. Nothing is written into another repository from a check; scratch clones go in a temp folder and are deleted
   afterwards. Screenshots are never committed; each run deletes the last.

### The game screen fits; every other page scrolls (since v0.71.0, K378)

**The rule (owner decision of 2027-01-01).** The game screen, the running game itself, works without scrolling: it is
fitted (the next section). **Every other page** (the result, the lobby, the start page, a pause, a leaderboard, any page
that is not the game) may scroll when it has to, and **does not scroll where its content fits the window**. Such a page is
laid out compactly: it has the height of its content and the window scrolls as a whole; no fit shrinks it, and no scroll
box sits inside it. A page has one scroller, the window.

- **The switch:** `<DockedScreen otherPage markPage chat={…}>` (`css/page.css`, `src/react/pageKind.ts`). The screen and
  its content are as high as their content; the page's root carries `sk-other-page` in place of `sk-docked-page`; a
  `ScrollBox` or `Panel` inside is a plain box (no least rows, no held own row, no foot shadow, no Tab stop of its
  own); the chat strip is held at the window's foot (`position: sticky`), so the page's last line is reached above it.
- **Panels on these pages are flat** (`css/page.css`): no card frame, no ground, no radius, no shadow, whatever the
  panel's `look`; the side padding goes with the frame and the page's gap keeps the parts apart. A season (`tone`) is the
  one line above the panel, in that season's colour. So the page is a column of headings and their content.
- **The order on a result page:** the headline (the page's `h1`), the winners (a `Podium`), the reveal (a `Panel`), then the
  full standings (a `Ranking`). **In a lobby:** the settings (a `Panel`), then the list of players (a `Ranking`).
- **The start page** is `StartCard` on an other page: flat, not fitted, no scroll box of its own (the `signature` prop is
  gone), then what the game adds below it (the players waiting).
- **A wide table** (a leaderboard at a phone's width and a large root font) never makes the page scroll sideways: a
  `Ranking` in the table form scrolls inside its own box, which is then a Tab stop; the Panel's body is never wider than
  the Panel. The game passes `scroll={false}` and has no own wrapper for this.
- **What a game deletes:** every `ResultFrame` and its overrides (`.sk-result*`, `--sk-result-*`, `--sk-places-min`, the
  frame's data attributes), the marks `data-sk-two-columns` and `data-sk-large-text`, the sweep's `rowsMeasure`,
  `partFacts` and `resultLines`, and its specs of the result frame's boxes. Step by step, per page: docs/ADOPT-v0.71.0.md.
- **Proof, for every page screen:** `showcase/otherPage.spec.ts` opens it at 1280 x 630 and 1279 x 663 at 1.5 and at the
  phones 412 x 915 at 2.625 and 390 x 844 at 3, at a 16 and a 32 px root font, in light and dark, and asserts: where
  the content does not fit the window the page scrolls as a whole and its last line is reachable above the chat strip; where it
  fits (a window of 4000 px) the page does not scroll at all; nothing is held, framed, cut, wider than the window or a scroll
  box of its own. A game's page takes the same check in its sweep. **Phone windows belong to every piece of work and
  every proof on such a page.**

### A screen meant to fit (K127)

A screen meant to fit (the game screen: a round with its board and its players) shows everything in one view with no
scrollbar in every desktop window from 1024x600 up, including 1280x630 and 1279x663 at 1.5. Panels show their
content whole. (A result, a lobby and a start page are not such screens since v0.71.0: see the section above.)

1. Use the kit's fit (`useFitScale`, `fit.css`). Its scale goes from 0.6 to 1.5; text never goes under 14 px;
   touch targets stay 44 px (24 px in a dense list).
2. At the 0.6 floor a screen that is still over is never cut. It scrolls as a whole with "More below", and every
   box keeps its rounded bottom edge in sight at the end.
3. A part that can be left out marks itself `data-sk-gives-way`; the kit drops it before it scales anything
   under 1. A game never hides a part with a rule of its own.
4. A list longer than the window scrolls in its own box and keeps at least its least rows whole (a result keeps
   its first 3 placings whole). A row that is a block of lines marks the lines `data-sk-row`.
5. A game writes no media query, container query, breakpoint, zoom or fixed px for a width, height or text
   size, and no `overflow: hidden` to make a screen fit (K155). The kit's switch points are the only ones: see
   "The view's marks on the page's root".
6. Docked chat strip: 100 to 190 px, set per screen with `--sk-dock-strip-height`.
7. Check it at the three windows at full size. A screen that reaches the floor is also compared with the last
   release (scale per screen and window). A re-check after a fix runs only what the fix can change, at those
   three windows.

### The fit grows (since v0.58.0, K158)

Owner release of 2026-12-09, on the wishes of Bingo and Mini Games, for every game. `settle` (`useFitScale`,
`watchFit`) finds the **largest scale at which the fixed parts fit**: below 1 as before (scale floor 0.6), and
now above 1 too, up to **one ceiling for every game, 1.5** (`FLOORS.ceiling` in `src/fit.ts`, `--sk-fit-ceiling` in
`fit.css`, equal in `tests/fit-floors.test.ts`). Why 1.5: a 1920x950 window is 1.32 times a 1280x720 one by
height, so 1.5 leaves room for wider windows. Since v0.67.0 the floors are not exported and a fit takes no game.

- **A fit moves no scroll and fits for a size (since v0.69.0, K320).** Every fitting keeps the scroll of the root, the boxes around it and the page. A change of size of the box, the root or a fixed part asks for a fitting; a changed text, node, style sheet or an opened `<details>` asks for a check, one reading at the settled scale, and a fitting only if it differs. No timer.
- **Growing is the default.** A screen that wants the old behaviour (1 at most) passes `grow: false` in the
  fit options (`useFitScale(signature, self, { grow: false })`).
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

### The strip is an overlay, and lists show what fits (since v0.67.0, K213)

"More below" is drawn over the bottom edge of a scrolling box, on a fade of the page's ground, and takes no height
(owner decision of 2026-12-22; up to v0.66.11 it was the box's bottom border, with a probe for a box as high as its
content, a carry of the wheel and of a swipe over it, and a cut to whole rows). So the box's height never depends on
its sign, a wheel or a swipe over the sign scrolls the box as anywhere, and the keyboard stops above it
(`scroll-padding`). A box that is a list shows:

- **its least rows always whole**: the least rows (`leastRows`, a result's first three placings) and, where more
  follows, the sign's room under them (`data-sk-floor`, `src/leastRows.ts`);
- **below them whatever fits**: a half row under "More below" is allowed, also when a screen is newly shown. No row is
  moved, shrunk or cut to make the view end on a whole row;
- **a heading is never cut**: where the foot of a docked screen's content would cut a heading, the part goes below
  the fold and a narrow empty band (smaller than the part's first row, no more than half of the view) stays above
  the sign (`src/foldHeadings.ts`). A heading the foot shows whole stays where it is;
- **a board is never a list** (K219, v0.67.1): half rows under the sign are for lists only. A game board or a game's
  drawing (`useDrawingBox`, `data-sk-draw`) is always shown whole and never lies under the sign; the fold takes a
  drawing the sign would cover below the foot as a whole, and at the floor the page scrolls rather than cut a board;
- **the sign has no ground of its own** (K220): a blurred band over whatever lies there, its words in the box's own text colour, so a gradient, a transparent
  panel or a dark card shows no pale rectangle. A game sets no colour for it.

A screen that is still over at its floor is never cut flat. The fit marks it `data-sk-fit="scroll"` and its box scrolls
with the sign; where a scroller of the game's own lies between the parts and the box (`overflow: auto` on a grid: Mini
Games' `.round-result`), it takes the overflow itself, so the kit gives every such scroller inside the box (more
content than height) the sign while the screen is over (`markInner` in `src/fitScroll.ts`). What a game does: nothing; where the
screen is over at the floor by a few dozen px (Seasonal Target's right column at 0.60), the column is the game's to
shorten. Nothing moves after the user scrolls (K204): the probe puts the position back.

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
under 760 px high 100 px, as before. The call slot
and the result's floor follow the real strip height, which `dockStripHeight(windowHeight, element)` answers in a script
(`element`: the parent that holds the property, the page by default). The strip's two limits are named values (K328): `DOCK_STRIP.least` (100 px) and `DOCK_STRIP.full` (190 px), exported from `@seasonal/kit`, the numbers the stylesheet clamps to; a game that plans its screen around the strip reads them there and does not type 100 or 190 again.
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

### The view's marks on the page's root (since v0.58.0, K164; every switch point since v0.59.0, K167)

The kit decides every shared switch point in one function (`src/viewMarks.ts`), from the window's size and the computed root font size, in root-font steps (rem): the px value at a 16 px root font divided by 16. It follows a browser's font setting and a root font set on the page (the sweep and sk-compare dispatch `sk-root-font` after setting it), on load, resize and `sk-root-font`, and marks `<html>` while any kit component that has a switch point is mounted (the dock, the game bar and header, the result, the call slot, the ball and the phase strip call `useViewMarks`; `useDockView` is the same for a game's own component). A mark with no value is on, absent is off:

| Mark                                        | On when                                                                      | Rem                |
| ------------------------------------------- | ---------------------------------------------------------------------------- | ------------------ |
| `data-sk-view="desktop"` or `"phone"`       | phone: narrower than the width below, or in portrait (a square too)          | 56.25 (900 px)     |
| `data-sk-under-640`, `-600`, `-400`, `-360` | the phone's steps: at most 40, at most 37.5, at most 25, under 22.5 rem wide | 40, 37.5, 25, 22.5 |
| `data-sk-signed-in-as`                      | "Signed in as" shown: from this width                                        | 100 (1600 px)      |
| `data-sk-low-strip`                         | the low strip and the call slot with it: under this height                   | 47.5 (760 px)      |
| `data-sk-low-sheet`                         | the phone's open chat shrinks: at most this height                           | 40 (640 px)        |

The kit's CSS has no media query on a width, height or orientation: it switches on these marks, with `:where(html[…])` so a rule keeps the specificity the query gave it (tests/switch-marks.test.ts). A game's CSS may read them as a hook for a part's look, `html[data-sk-view="phone"] .x { … }`: no second switch point (K155), so a rule there changes a look, never a size by window. At a 32 px root font a 1280 × 720 window is 40 × 22.5 rem: a phone with the low strip and the low sheet. `foldBelow` and the call slot's and the strip's heights count px at a 16 px root font (`viewWidthPx`, `viewHeightPx`). The fit floor stays 0.6. (The figure's `<svg>` has its own `data-sk-view`, `full` or `bust`; the two are on different elements.)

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

## Project settings (K224, K225)

**Claude Code.** Every project's `.claude/settings.json` follows [docs/templates/claude/settings.json](templates/claude/settings.json)
(`<repo>` is the project's own repository name), plus only its truly own entries (for example `docker *` where a
project needs its dev containers). The kit's guard comes with it, copied unchanged from
[docs/templates/claude/](templates/claude/command-guard-NOTES.md): `.claude/hooks/command-guard.mjs` with
`shell-scan.mjs`, `readOnly.mjs` and `envRead.mjs`, and its three tests. Read-only commands may be chained,
nothing that changes state, no worktrees, no reading a `.env` file, no git option that runs a program.

- A session never widens its own permissions. Auto mode refuses that, and that is intended. A settings change is
  made once by the owner's approval: the owner switches the session to "Ask before edits", the session makes the
  edit, the owner approves the prompt and switches back to "Auto".
- Stay with the session in every project: stop only processes you started, use your own ports, never read `.env`,
  nothing on the VPS. A new game copies the template on day one.

**GitHub, for a new project, top to bottom** (state of the five repositories on 2026-12-23 in the last column; a
session runs the `gh api` form, path first and never DELETE, only after the owner approves it):

| Setting (click path in GitHub's web interface)                                                                                                 | `gh api repos/weudlll-cyber/<repo>…`                                                                                                                    | Differs on 2026-12-23                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Public (Settings, General, Danger zone), licence AGPL-3.0-or-later (a `LICENSE` file)                                                          | the owner's step (2026-11-26)                                                                                                                           | none                                               |
| Merge commits allowed; delete head branches on (Settings, General, Pull Requests)                                                              | `-X PATCH -F allow_merge_commit=true -F delete_branch_on_merge=true`                                                                                    | the four games: delete head branches off           |
| `master` protected (Settings, Branches, or Rules): the CI jobs and CodeQL required, up to date, no force-push, no deletion, linear history off | `/branches/master/protection -X PUT --input protection.json`                                                                                            | up to date: not Bingo, Mini Games, website         |
| Tags `v*` cannot be deleted or updated (Settings, Rules, Rulesets, a tag ruleset)                                                              | `/rulesets -X POST --input tags.json`                                                                                                                   | no tag ruleset: Mini Games, Cases, website         |
| Actions: default `GITHUB_TOKEN` permission read only (Settings, Actions, General); actions pinned by SHA (zizmor and actionlint check it)      | `/actions/permissions/workflow -X PUT -f default_workflow_permissions=read`, `/actions/permissions -X PUT -F enabled=true -F sha_pinning_required=true` | read only: all; SHA pinning enforced: the kit only |
| Settings, Code security: dependency graph, Dependabot alerts, secret scanning and push protection on; CodeQL by the repo's own workflow        | `/vulnerability-alerts -X PUT`, `-X PATCH` with `security_and_analysis`                                                                                 | none (all five on)                                 |
| Renovate: the GitHub app installed for the repository (owner step, github.com/apps/renovate), with the repo's `renovate.json`                  | the owner's step                                                                                                                                        | not read tonight                                   |
| Local folder `C:\Users\weudl\<repo>`, own ports noted in [HOW-TO-CHECK.md](HOW-TO-CHECK.md), `.claude/settings.json` from the template         | not GitHub                                                                                                                                              | none                                               |

The games also allow squash and rebase merges (the kit allows merge commits only). Nothing here is changed tonight.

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
| Two-factor sign-in with TOTP and recovery codes stored as HMAC-SHA-256 with the server's key (K20); plain SHA-256 codes no longer verify (owner decision of 2026-12-25).                                                                                                                                                                                                                                                                | `src/server/totp.test.ts`, `recoveryCodes.test.ts`                                                                                                                    |
| A return path stays on the site (`safeNext`); the chat frame is sandboxed (K17) and sends `strict-origin`; a frame from another origin is for local development on a loopback host only (`OriginChatFrame`).                                                                                                                                                                                                                            | `src/server/guards.test.ts`, `src/react/dock.test.tsx`, `dockRequests.test.tsx`                                                                                       |
| A Content Security Policy and framing headers on every page (`frame-ancestors`: the website only). The kit's `securityHeaderSet` is that policy as data (K63); a game hands it to `securityHeadersHook` and sets no HSTS of its own.                                                                                                                                                                                                    | each game's security pass ([security-pass.md](security-pass.md) is the kit's)                                                                                         |
| Dependencies are scanned and pinned exactly; actions are pinned to a full SHA, every job has a time limit and the least permissions; Renovate updates them in reviewed PRs, never automerged.                                                                                                                                                                                                                                           | CI `osv-scanner`, `analyze` (CodeQL); `sha_pinning_required` (K24); `tests/renovate.test.ts`, `tests/workflows.test.ts`                                               |
| Before a minor or major release, a security pass with a fresh, independent reviewer.                                                                                                                                                                                                                                                                                                                                                    | [RELEASING.md](RELEASING.md) step 2; [security-pass.md](security-pass.md)                                                                                             |

## Hygiene, tests and docs

| Rule                                                                                                                                                                                                                                                                                                                                                                             | Enforced by                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Every source file starts with a header: what it is, why it exists, where it came from (repository, path, commit). Important blocks get inline comments.                                                                                                                                                                                                                          | review                                                                               |
| A file has about 300 lines at most (a test 400), a guide and no wall: split by responsibility, and where a file is clearer longer it carries `/* eslint-disable max-lines -- <reason> */` as its first line with a real reason (`tests/max-lines-reason.test.ts`); never shorten names or merge lines to get under it. A function has at most 60 lines, a complexity at most 12. | ESLint `max-lines`, `max-lines-per-function`, `complexity` (CI `verify`, pre-commit) |
| No dead code, no unused variables or exports, no `console.log` outside the CLI scripts. Search before writing a helper; name each reused one in the report.                                                                                                                                                                                                                      | ESLint, strict `tsc`, knip nightly; review                                           |
| What the kit has, a game takes from the kit. A shared class, keyframe, data attribute or custom property is `sk-` / `data-sk-` / `--sk-` prefixed (`--fit` is the one exception).                                                                                                                                                                                                | `tests/prefix.test.ts` (K7, K31, K45); ADOPTION.md                                   |
| Formatting is Prettier's. The season colours are the website's, never edited by hand.                                                                                                                                                                                                                                                                                            | pre-commit hook, CI `verify` (`format:check`, `scripts/season-check.mjs`, K3)        |
| Every rule gets a test that fails without it. No test written only for the number. Coverage stays at 95 % or more of lines, branches and functions.                                                                                                                                                                                                                              | Vitest thresholds (CI `verify` fails below); review                                  |
| What only a browser shows is tested in a browser, layout measured, not read from text. Axe with the WCAG 2.0–2.2 A and AA rules finds nothing serious, in light and dark, at desktop and phone sizes.                                                                                                                                                                            | the kit's `showcase/layout.spec.ts`; CI `showcase` (required, K19); each game's e2e  |
| Text never goes below the floor (K14): `FLOORS` in `src/fit.ts` and `fit.css`, one set for every game, with the scale floor 0.6.                                                                                                                                                                                                                                                 | `tests/fit-floors.test.ts`; the game's size tests                                    |
| Test data and screenshots are cleaned up: each run starts empty and leaves nothing committed. Tests never wait on the clock: time is passed in. Database and seeds: "Where a check may look and write".                                                                                                                                                                          | the showcase's global setup; `.gitignore` (K16); review                              |
| `docs/DECISIONS.md`: dated facts, numbered, never reversed without a task that says so. `docs/BACKLOG.md`: part one open, part two done; a closed item moves to part two and names what closed it. `docs/OPEN.md`: the questions only the owner can answer. `CHANGELOG.md`: every change, and for a release its "Migration, per game".                                           | review; [RELEASING.md](RELEASING.md)                                                 |
| Docs, headers, CHANGELOG, BACKLOG and OPEN change in the same commit as the code. Links between the repository's own files stay valid.                                                                                                                                                                                                                                           | review; CI `docs` (lychee, offline)                                                  |

### The code-quality gates every project gets (K269, K272)

Owner order of 2026-12-27. Each project gets five tools. They are built in the kit (K272, `tools/gate.mjs`, the
manual is [tools/quality-gates.md](tools/quality-gates.md)); each game takes them with its own adoption.

| Gate        | Tool                  | What it finds                                                    |
| ----------- | --------------------- | ---------------------------------------------------------------- |
| `knip`      | knip                  | unused files, exports, dependencies                              |
| `jscpd`     | jscpd                 | copied code                                                      |
| `depcruise` | dependency-cruiser    | imports that break the layers, import cycles                     |
| `sonarjs`   | eslint-plugin-sonarjs | complex or deeply nested code, beyond the cyclomatic limit of 12 |
| `stylelint` | stylelint             | duplicate selectors and properties, dead style rules             |

- **In every pull request** (`ci.yml`, job `gate`, one run for each gate, in parallel with the other jobs, so it
  adds no time to the whole run): `node tools/gate.mjs <gate> --base .base-checkout`, with the base branch checked
  out beside the change.
- **Fails only on what is new.** A finding is new when its key is on the head and not (as often) on the base. The
  key is the file, the rule and the finding's own text or fingerprint, never a line number, so a finding whose lines
  moved is not new; the base is judged by the head's rules (its five config files are copied over it). The stock does
  not block a task; a task never makes it larger. None of the tools has a baseline mode that does this, so none is used.
- **Nightly** (`quality-stock.yml`): `node tools/gate.mjs stock` counts the whole stock of the five. The counts and
  the whole list are the run's summary, and the artifact `gate-stock` holds `stock.md` and `stock.json`; the stock goes
  on "The nightly runs" fault list (K186). Read it like any nightly: `gh run view <id>`, the summary first.
- **By hand:** `pnpm gate <gate>` counts one gate's stock, `pnpm gate <gate> --base <a throw-away checkout of the
base>` shows what is new, `pnpm gate stock --out <folder>` all five.
- **Rules:** `knip.json`, `.jscpd.json`, `.dependency-cruiser.cjs`, `stylelint.config.js` and, for sonarjs, a block
  of `eslint.config.js` that is added only under `SK_SONARJS=1`, so `pnpm lint --max-warnings 0` is unchanged. A rule that
  fights a written convention is set in its config with the reason beside it. The per-file line limit stays a guide
  (K267): no gate makes it a hard rule.

- **A game takes them through the package** (since v0.69.0, K300): the command `sk-gate` and the templates of the rule
  files and of `sk-gate.json` are in `@seasonal/kit`; a game copies no runner, calls `pnpm exec sk-gate <gate> --base
.base-checkout` and `pnpm exec sk-gate stock`, and keeps only its own rule files and settings
  ([docs/tools/quality-gates.md](tools/quality-gates.md), "What a game takes").

Enforced by the kit's `ci.yml` and `quality-stock.yml`; a game's until it has adopted them, by review.

## How a Seasonal game looks

The values are in css/tokens.css and shown in the kit's showcase
(`pnpm showcase:build`, `showcase/`); they are not copied here.

| Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Held by                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every colour, font, size, space, radius and shadow comes from the kit's `--sk-` tokens, never a literal in a game's CSS; a game adds only its own arena tokens, in its own file (tokens.css header; [code-review-checklist.md](code-review-checklist.md) 3).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | In the kit: `tests/css-vars.test.ts` (the kit's CSS reads only tokens, `--sk-` or `--fit` properties), `tests/tokens.test.ts` (nothing game-specific in tokens.css), `tests/css-literals.test.ts` (no colour literal in the kit's own CSS but two documented). A literal in a game's own CSS: the kit has no check for it; review. |
| The season colours are the website's, copied, never edited by hand; light and dark show them equal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | CI `verify`: `scripts/season-check.mjs`, `tests/season-check.test.ts` (K3)                                                                                                                                                                                                                                                         |
| Text and controls meet WCAG AA contrast (4.5:1) in light and dark: text and muted text on the page, surfaces and card, the text on each season colour, the pill, the focus ring.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `scripts/contrast.mjs`, `tests/contrast.test.ts`; axe in CI `showcase` in both themes                                                                                                                                                                                                                                              |
| The font is Luxora Grotesk: `--sk-font-family` is `'Luxora Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif`, Bold for headings, Book for body. The files are in the kit's `fonts/` and a game loads them with `@seasonal/kit/fonts.css` ([README](../README.md)). The font belongs to the Seasonal Tokens project, which bought it; it is not covered by the kit's AGPL licence; the owner approved shipping it in the kit on 2026-11-20 (K8, [fonts/README.md](../fonts/README.md)), and the files are byte-identical to the copies in Mini Games, Bingo Royale and the website.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `tests/fonts.test.ts` (every `url()` resolves, no unused file, the family names agree, every file keeps its sha256)                                                                                                                                                                                                                |
| Text sizes come from `--sk-font-size-small`, `-body`, `-lead` and `-title`; the sweep's probe reports a visible text in none of the four (`textSizes`, since v0.41.0); on a fitted screen text is set in the scaled forms `--sk-fit-font-size-small`, `-body`, `-lead` and `-title` (the token times `--fit`, floored; the title at the display floor; defined on the fitted root in `css/fit.css`, since v0.49.0, K136; a part shown both inside and outside a fitted root writes `var(--sk-fit-font-size-body, var(--sk-font-size-body))` (the same for the others), and a part only ever inside one keeps the plain `var(--sk-fit-font-size-body)`), never in an own `max(var(--sk-floor-text), calc(var(--fit, 1) * Npx))`, and the probe accepts them in every game, so no game lists its scaled sizes (and, since v0.58.0, K163, it measures in one unit under a page zoom on the root) (`intendedTextSizes` only for a size an owner decision names, such as Bingo's ball number, K18); a scaled size never goes below its floor: `FLOORS` and `css/fit.css`, one set for every game (K14), each in px at a 16 px root font and, the target floor apart, in proportion under a larger one (since v0.42.0), and the text and badge floors (`--sk-floor-text`, `--sk-floor-badge`, 14 px) written once in tokens.css, so a game that loads no fit.css has them (K41; fit.css writes the others). | `tests/fit-floors.test.ts` (fit.css equals `FLOORS`), `tests/floor-default.test.ts`                                                                                                                                                                                                                                                |
| Every pointer target is 24 × 24 CSS px at least (K33, `MIN_POINTER_TARGET`, `--sk-min-target`); the touch floor is 44 px in every game at every root font (K14; 24 px in a dense list, K117), and a control takes it as its `min-height`, so it grows with its own text and never clips it; the kit's bar buttons and back link are 44 px (`--sk-hit-target`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `tests/focus-and-targets.test.ts`, `tests/fit-floors.test.ts`; axe `target-size` in CI `showcase`                                                                                                                                                                                                                                  |
| The bar's icons are strokes on a 24 × 24 grid in `currentColor`, round caps and joins, stroke width 2 (`GameBar.tsx`, `BarIconName`; the same grid and stroke for a new icon, CHANGELOG [0.12.0]).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `src/react/barBack.test.tsx` pins the `prefs` icon's grid and strokes; no test pins every icon's stroke width, so review checks a new icon                                                                                                                                                                                         |
| Light is the default, dark replaces the colours on `<html data-theme>`, and a stored choice wins over the system's setting; `browser/theme-init.js` sets it before the first paint.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `src/theme.test.ts`, `src/react/shell.test.tsx`; the showcase's screens and axe in both themes (CI `showcase`)                                                                                                                                                                                                                     |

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
- **Room for the season pill in the game bar (K327):** the class `sk-bar-lead` on the pill a game hands `GameBar` as `lead` makes it a row 36 px high on a desktop and `--sk-hit-target` (44 px) on a phone, level with the bar's buttons; `sk-bar-lead-icon` on its picture is 1.6 rem square. The pill's look (colours, the season) is the game's; a lead without the class is as it was.
- **The header is hidden while a screen runs its own bar (K326):** `useFocusMode(true, true)` sets `data-sk-header-hidden` on <html> as well as `data-sk-focus`, and the kit's own header (`sk-header`, css/header.css) is not drawn (nor is its scroll padding kept). Off by default (`useFocusMode()` hides nothing): a game that uses the focus mode with the kit's header keeps it. A game's own header is still its own rule on `html[data-sk-focus]`.
- **The docked page marks itself (K325):** `<DockedScreen markPage>` puts `sk-docked-page` on `#root` while it is mounted (`markPage="<selector>"`: on the nearest ancestor that matches, for a page whose root is another element), taken off after and only if the screen put it there; every game did this itself. Off by default: a screen that did not mark its page is not given a sized one by an upgrade; a page that is sometimes not the sized one (a host's frame) says `markPage={false}` there. The game deletes its own copy when it switches.
- **Dock and chat:** `DockedScreen`, `ChatDock`, `WebsiteChatFrame` (`dock.css`); `withoutChat`
  for a screen with no dock (it still follows the keyboard); `useDockSight` for a game's own
  frame in the dock; `onUnread` for the bar's count. On a phone the open sheet is never taller than the
  space visibly left above the bar (K50): the game's root is `var(--sk-visible-height, 100dvh)`
  high, and the head and the bar stay visible.
- **The low strip** (K126): in a desktop window under 760 px high the strip is 100 px and the chat
  inside has 90 px. A game's own chat puts its messages beside its field there, so the field keeps
  its target size and two or three messages show whole at both fonts (`showcase/Fixtures.tsx`
  `OwnChat`, measured by `showcase/strip.spec.ts`). The website's chat frame lays itself out.
  A game may set its own height for it: `--sk-dock-strip-height: 150px;` on
  `:root` (or any parent of the docked screen), in px, from 100 to 190; lower or higher is kept
  inside, unset or not in px is 100. (`--sk-dock-low-height` of v0.54.0 is gone since v0.67.0.) The call slot is as high as the strip, and the
  result's rows and the sweep use the strip's real height, so a taller strip only means the result
  scrolls sooner in a short window (K138 keeps the first three places whole). A script that needs
  the number (the call slot's size) takes `dockStripHeight(window.innerHeight, parent)` and passes it to
  `callSlot` as `stripHeight`.
- **Call slot:** `callSlot`, `CALL_SLOT` (`call.css`). With a call id the dock's slot frames the
  website's call view (`CallFrame`, `callEmbedUrl`; K44) and follows its size; with none it takes
  no room.
- **Fit floors:** `useFitScale(signature, self, options)` and `fit.css` with the game's `data-sk-game`; a fit
  takes no game and always fits again once web fonts have loaded (since v0.67.0); a default text floor in `tokens.css` for a game with no `fit.css`
  (K41).
- **Start card:** `StartCard` (`frames-start.css`): the start page, flat and not fitted, inside `DockedScreen otherPage` (K378). The result frame (`ResultFrame`, K42, K93, K137, K138, K144, K190) is gone (K371, K378): a result is a page that scrolls as a whole, built of `Panel`, `Ranking` and `Podium` inside `DockedScreen otherPage` (docs/ADOPT-v0.71.0.md).
- **Sign-in:** the website sign-in in the client (`websiteSignInHref`, `signInAgain`) and on the
  server (`websiteSignInCheck`, `safeNext`, TOTP, recovery codes, `SessionEnds`).
- **Failure brake:** `FailureBrake` for the failed tries of a sign-in, in every game (K46); a
  route that can be tried in parallel takes `reserve(key)` and ends the attempt (K92); the rules
  and keys stay in the game.
- **Local paths:** `isLocalPath(path)` from the package root for every redirect target or link a
  game builds from text it was handed (a `next` parameter, a return path): true only for printable
  ASCII with one leading slash, no `//` and no backslash, so `/\t/evil.example` and `//evil.example`
  are refused. The kit's `safeNext` and the frame and sign-in builders use it already. The website
  keeps its own copy until it adopts (audit 03-1 and 14-1).
- **Rate limiter:** `RateLimiter` with the game's own rules, for the routes other than sign-in.
- **Addresses a game stores or counts** (owner decision of 2026-12-25): `storedAddress(ip)` is what a
  game may store of a visitor's address (an IPv4 address as its /24, `203.0.113.0/24`; an IPv6 address
  as its /48, `2001:db8:1::/48`) and `rateLimitKey(ip)` is what a limit counts by (an IPv4 address as
  itself, an IPv6 address by its /64, `2001:db8:1:2::/64`). An IPv4 address written as IPv6
  (`::ffff:a.b.c.d`) is the IPv4 address in both; a zone id (`%eth0`) is ignored. Text that is no
  address gives `null`: the caller then **stores nothing** (and a limit counts the request under one
  shared key of its own, never skips it). Pass the TCP peer or the address the game's proxy rule
  trusts, never a forwarding header's text unchecked. Replaces: Cases' `apps/server/src/addressKey.ts`
  (`addressKey`); Mini Games' `apps/server/src/http/routes/auth.ts` (the limits keyed by
  `request.ip`: guest, register), `websiteSignIn.ts`, `handoff.ts`, `password.ts`, `accountExport.ts`
  and `auth/sessionPlugin.ts` (keys) and `admin/pgAuditLog.ts` with `adminGuard.ts` and
  `twoFactor.ts` (`actor.ip`, stored in full today: store `storedAddress` instead); Bingo's
  `http/routes/auth.ts`, `passwordReset.ts` and `auth/sessionPlugin.ts` (limits keyed by
  `request.ip`; its audit log stores no address); the website's `server/src/accounts/loginRoutes.js`
  (`keyGenerator`) and `server/src/chat/socket.js` (the client address chain). Found by a code search
  on GitHub of 2026-12-26, which may miss a place: each project greps `request.ip` and
  `remoteAddress` when it adopts.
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
  screen's answer (`useApiGetRetry(api, path)` gives `{ state, retry }`: `retry()` asks the same path again and
  shows `loading` meanwhile, K352); the game keeps its rule for a lost session and its error sentences. A request
  that needs a second sending (a two-factor step-up) uses its `retry` (K100), no wrapper. A call ends after
  10 s without an answer as `NO_ANSWER` (`timeoutMs` on the client or one call: a long upload sets its own).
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
  it was handed (K62). A request body is text or bytes (a `Buffer` as web-push
  sends it); another kind is refused, never dropped.

## Building blocks (K263)

Owner decision of 2026-12-25. The kit is a building-block system: a game, the website, a bot's admin
pages and the race choose kit blocks and draw only their own game on a play area. A need that a project
has and no block covers becomes a new kit block, never the project's own build. Every block has a usage
note below and a minimum space in the table "Where a part stops shrinking or growing"; the sweep checks
that no block gets less than its minimum (`shortBlocks`, `src/testing/probeBlocks.ts`). A block carries
`data-sk-block="<name>"` on its root, which is how the sweep finds it. Every block goes through four steps:

1. **A removal list before building.** Per project, file by file: which own build the block replaces and
   what the project still supplies (content only, no layout).
2. **Built clean.** One cause per rule; no special case for one game; no game name in code; no forced
   override (`!important`) unless the kit states why; no value that is right at one window size only. The
   git history of the spot is checked first, and where a spot was patched before, it is rebuilt at its cause.
3. **Proven.** A usage note and a minimum space here, the kit's unit tests, a showcase screen
   (`?screen=blocks`, light and dark), and the sweep checks the minimum space.
4. **Adoption.** Each project switches and deletes its own build in the same change; nothing old stays
   beside it.

Every block is `sk-` classed (`css/blocks.css`, taken in by `components.css`), uses the kit's tokens and
buttons (`sk-btn`, 44 px, `--sk-hit-target`), and keeps its text at or over the floor of 14 px. A block
holds no words of its own beyond the ones named below ("Keep", "Try again", "Help", "Loading…"); the
sentences are the project's.

### Action: `useAction`, `ActionButton` (K263)

- **For:** any button that calls the server. `useAction()` gives `{ busy, error, run(action) }`; `run`
  never throws, so `void run(...)` is a click handler, and a second `run` while one is running does
  nothing. A refused ack (`{ ok: false, error }`) and an `ApiError` become one plain sentence: the
  server's own, else its reason, else "the server answered 500"; status 0 is "the server did not
  answer"; any other failure is "something went wrong" (a library's message is never shown).
  `sentenceOf(error)` is the same sentence for a project's own code. A project's own words
  (K347): `useAction(words)`, `sentenceOf(error, words)` and `<ActionButton words={…}>` take
  `{ failed, noAnswer, refused, answered(status) }`, each one optional, in the place of "something went
  wrong", "the server did not answer", "the server refused it" and "the server answered 500"; the
  server's own sentence still comes first. `ActionButton` runs an action
  through it: disabled and `aria-busy` while it runs, its label unchanged unless the caller gives a
  `busyLabel`, the failure as an `ActionMessage` under it, tied to the button by `aria-describedby`.
- **The project gives:** the action (a function that returns a promise), the label, the tone
  (`plain`, `primary`, `danger`), and `onDone` where something follows a success. **Which to use where
  (K338):** a button that is not in a form: `ActionButton`. The button of a `<form>` that sends it: `ActionButton
submit` (`type="submit"`, same busy state and error line; Enter in a field presses it after the browser's own
  checks, `required` and `pattern`, and the page does not reload; the project's `<form>` has no `onSubmit`). Only a
  form that needs its own `onSubmit` (it reads several things at once, it shows the error elsewhere) calls
  `useAction().run` there and puts the same `ActionMessage` where the form wants it, with a plain `sk-btn`.
- **Watch for:** the action must reject, or return a refused ack, when it fails; one that swallows its
  own error shows nothing. The button keeps its label while busy: a swapped word makes the button jump.
- **Minimum space:** 44 px high, as wide as its label; the message under it wraps and is never under
  14 px.

### Confirmation: `ConfirmButton`, `useConfirm` (K263)

- **For:** a change that must be asked once more (a delete, a role change, an account removal) in the
  page, never `window.confirm` and never a window over the page. `ConfirmButton` shows its label; pressed,
  the same place shows the question, the confirm button and "Keep". Confirm runs the action through
  `useAction` (busy, the refusal as one sentence under the question, which then stays open); "Keep" and
  Escape go back and send nothing. Focus moves to the confirm button and returns to the button on
  close. `typed="Anna"` adds a field and keeps confirm locked until exactly that text is typed (an account
  deleted by its own name); the focus then goes to the field. `useConfirm()` is the same question for a
  change that is not a button: it returns `{ element, ask }`; call `ask(request)` (`question`, `confirmLabel`,
  `keepLabel?`, `danger?`, `typed?`, `action`) from the control's `onChange`, put `element` beside the control, and apply
  the new value only inside `action`. The control, controlled by the project, keeps its old value until
  then; on close the focus returns to what held it.
- **In a bar (K355):** `inline` puts the plain question on one line: the question takes the room the two buttons
  leave and is cut with "…" (its whole text is the tooltip where it is a string), the buttons keep their size and
  stay on the line, also on a phone; a refusal takes its own row under them. The second question of `after` keeps
  it. Not for `typed` or `input`, which need their rows. **The game's marks (K356):** `data-testid`, `title` and
  `className` stand on the button before the question and on the form after it, the class behind the kit's.
- **The project gives:** the label (`ConfirmButton`), the question as one sentence that says what happens,
  the confirm label (a verb: "Delete", "Change role"), `danger` for what cannot be undone, the action
  (a promise that rejects or returns a refused ack on failure) and `onDone`. `keepLabel` (K333; `ConfirmButton`
  and `ask`) is the word of the button that goes back: "Keep" where none is given, "Cancel", "Keep playing" or
  "No" where the game's words are those (a block swap never changes a visible word). `input` (K341:
  `{ label, type?: 'text' | 'password', minLength?, maxLength? }`) adds a field the action needs, a reason for the
  audit log, a password or a code: the confirm button stays locked until it has `minLength` characters (1 where
  none is given) and `action(input)` receives the text, trimmed (a password as typed). `after` is a second
  `ConfirmRequest` asked in the same place once the first action worked, in place of closing (a step-up code after
  the question): its own `input`, `keepLabel`, `danger` and `action` apply, `onDone` runs after the last, and "Keep"
  at any step closes the whole without it.
- **Row actions (K340):** the actions of a table row are kit buttons, not links and not a quiet form of
  `ConfirmButton`: **Edit** is the plain `ActionButton`, **Delete** is `ConfirmButton danger` (it asks in the row's
  cell, as everywhere). The kit has no quiet or link look for a button (no token or class of it exists), so none is
  added for tables; a project that wants its rows quieter sets the table's own spacing, not the button's look.
- **Watch for:** the question is the project's sentence, not "Are you sure?". `danger` goes on the
  confirm button; the first button turns danger as well, so the red is seen before and after. One
  `useConfirm` asks one question at a time; a second `ask` replaces the first. Put `element` right
  beside the control: it is not a layer.
- **Minimum space:** the question line and two 44 px buttons; on a phone the buttons stand under the
  question at their own width (two 44 px buttons wrap under it where the row is too narrow), the same with or
  without the typed field.

### Messages: `FieldMessage`, `ActionMessage`, `Banner` (K263)

- **The banner's gap (K354):** a `Banner` that has a line after it in its place keeps one `--sk-space-2` from it; the
  last one adds none. A game sets another gap, or `0`, with `--sk-banner-gap` on the banner's `className`, not with a
  margin of its own.
- **The game's own marks (K350):** `ActionButton` (on the button), `ActionMessage`, `FieldMessage`, `Banner` and
  `LoadState` take `data-testid`, `title` and `className` on their outer element; the class comes after the kit's and
  never replaces them. `Panel` takes every `section` attribute; `Confirm` too (K356, see "Confirmation"); `Ranking` and
  `Podium` take the same three (K357).
- **For:** every sentence the page tells after something happened. One look for all (`sk-message`,
  `sk-banner`), from the kit's tokens in light and dark, text never under 14 px. `FieldMessage` is the
  error under one input: give it an `id` and write that `id` in the input's `aria-describedby`; it is
  announced when it appears, or not at all with `announce={false}` (a line that is there from the start, K349).
  `ActionMessage` follows an action: `tone="error"` is announced at once
  (`role="alert"`), `done` and `info` when the reader is free (`role="status"`); `ActionButton` and
  `ConfirmButton` already show their refusal in it. `Banner` is page-wide, tone `info`, `warning` or
  `error`, with at most one action button (`action={{ label, run }}`, run through `ActionButton`, so it is
  busy and shows its refusal) and a close button where `onClose` is given. A warning and an error also
  read out "Warning: " and "Error: " first, so the colour is never the only sign. **A banner that is not news
  (K339):** `announce={false}` is the static form, with no live role (a notice that stands on the page from the
  start, a state in a form); `className` adds the project's own class after the kit's (a place, a margin).
- **The project gives:** the sentence, the tone, the `id` for a field, the banner's action and what
  closes it. The banner holds no timer and asks no server: the project decides when it shows (a version
  check, a session that ended) and drops it on `onClose`.
- **Watch for:** one banner per page where it stands full width at the top of the main column (not inside
  a narrow card: it fills its place); a sentence says what happened and what to do, not "Error". Do
  not draw a message with a colour of the project's own.
- **Minimum space:** `FieldMessage` and `ActionMessage` one line of the small text, wrapping;
  `Banner` the full width of its place and 44 px high.

### Load state: `LoadState`, `useLoad` (K263)

- **For:** the places where a list or a page has nothing to show yet. `LoadState` has four states:
  `loading` (busy; "Loading…", or with `skeleton` one skeleton row that is read out as "Loading…"),
  `empty` and `unavailable` (the caller's sentence; empty is "nothing here yet", unavailable is "not offered
  here"), and `failed` (the error sentence and "Try again", which calls `onRetry`). A project's own words
  (K347): `loading` takes its sentence as `children` ("Loading the match…", read out also with
  `skeleton`), `failed` takes `retryLabel` for the button. `useLoad(fetcher, key?)`
  loads on mount, when `key` changes and on `retry()`, and gives `{ kind: 'loading' | 'ready' | 'failed' }`
  with `value` or the failure `error` as one plain sentence. It never swallows a failure (a rejection, a
  throw, a rejection that is no error), drops a late answer of an earlier key and shows loading again, not
  the old value, while a retry runs. A third argument of options (K351): `keepLast` keeps the last answer as
  `ready` with `refreshing: true` while the next one is asked for (the first load is still `loading`);
  `set(value)` (on every kind) puts an edited copy in place of the answer until the next load, which wins;
  `onMissing` turns a 404, and only a 404, into a ready value; `words` are the game's own failure sentences
  (K347).
- **The project gives:** the fetcher and the sentences for empty, unavailable and failed. A project that
  asks by path and needs the whole `ApiError` keeps `useApiGet`.
- **Watch for:** `empty` is the project's test of its own value (`value.length === 0`); the block does not
  guess. Put the state where the content stands, not in a card of its own.
- **Minimum space:** one line, 44 px high with its retry button.

### Crash screen: `CrashScreen`, `CrashBoundary` (K299)

Owner order of 2026-12-29. A page that broke shows one screen in one look, not a white window.

- **For:** `CrashBoundary` around the page's root: a render below it that throws is replaced by `CrashScreen`, and
  `onError(error, info)` hears the error once (the project reports it where it keeps its reports; the kit sends
  nothing). `CrashScreen` is the page's whole window: the heading "Something went wrong", one sentence
  (`message`, default "The page hit an error. Reloading usually fixes it."), one "Reload" button and, under it,
  the project's `foot` (a build badge). The button reloads the page; `onReload` replaces that (a test, or a
  project that must clear something first). It is an alert, centred, in the kit's tokens, light and dark.
- **The project gives:** the boundary at the root, the reporting in `onError`, its sentence if the default does not
  suit, its build badge as `foot`. It deletes its own crash screen and its stylesheet in the same change.
- **Watch for:** a boundary catches only what React renders; an event handler, a timer or a promise that fails
  is the project's own handler's, which may show `CrashScreen` itself. Put the boundary above everything that can
  throw, the theme and the shell included, so the screen does not depend on them (it needs only the kit's
  stylesheets and the body's ground).
- **Minimum space:** the window (at least 100dvh, 100 % wide); at a large font it grows past the window's height and
  the page scrolls; the button stays 44 px and in reach, the text never under 14 px.

### Help: `HelpButton`, `HelpPanel`, `HelpContent`, `checkHelp` (K263)

Owner decision of 2026-12-25. Every game explains itself in one place, in one look.

- **For:** the "?" button (44 px, accessible name "Help") that `AppHeader` and `GameBar` take through
  one `help` prop and show in one fixed place: the header's controls just before the theme toggle (outside
  the folded menu), the game bar's last button. Pressed, it opens `HelpPanel`: a layer over the docked
  screen's play area, with the title, a Close button and the sections. The game keeps
  running underneath, the docked chat strip and the call stay in sight and usable, and the panel's body
  scrolls inside it (a Tab stop while it scrolls, with no foot shadow: it is running text, and the shadow is a
  list's, K271). It is not modal. The focus moves to Close when it opens;
  Close, the "?" button and Escape from inside it close it and give the focus back to the button. There is
  no route change, no new page and no data lost: nothing under it is unmounted. On a phone (the kit's phone
  view) the play area is the whole screen above the chat bar, and the panel fills it. A page with no docked
  screen gets the panel over the whole window (`position: fixed`).
- **The overlay layer (a general slot):** `DockedScreen` renders the content's box and one empty layer
  (`.sk-docked-layer`) in one positioned wrapper (`.sk-docked-content`); the layer has the box's place by
  CSS alone (`inset: 0`), takes no click itself (`pointer-events: none`; what it holds takes its own) and lies
  over the content under the chat sheet. `HelpPanel` is portalled into it (`dockedLayer()`, `src/react/dockedLayer.ts`)
  and fills it; nothing is measured and no script writes a size. The chat strip, the call slot and the bar are
  the dock's, outside the wrapper, so no overlay in the layer covers them. The layer is the slot for any
  later part that lies over the play area: portal it there and fill it, never measure the content's box.
- **The project gives:** one `HelpContent`, in English: `about` ("What it is about"), `round` ("How a
  round goes"), `points` ("Points and winning"), `controls` ("Controls") (all four required), `seasons`
  ("Seasons") and `questions` ("Questions") (optional), and an optional `title` (default "Help"). A section
  is `paragraphs` (short, in order) and/or one `list`, as plain text: no HTML and no Markdown (a `<` is
  shown as it is; the kit has no runtime dependency to render either). The headings and their order are the
  kit's. Pass it as `help={HELP}`, and nothing else; each game writes its own text when it adopts.
- **Test it:** the project's unit test calls `checkHelp(HELP)`. It throws, naming every fault, when a
  required section is missing or empty, an optional one is present and empty, a paragraph or list item is
  blank or not text, or a text holds HTML.
- **Watch for:** the help is for a person who has never played: what it is about, how a round goes, how
  points and winning work and what the controls do, in that order, short. Do not repeat the game's rules
  per season there; that is `seasons`. A game that draws its own "how to play" next to the lobby deletes it
  when it adopts (step 4).
- **Minimum space:** the button 44 px; the panel at least the play area (the sweep finds a panel smaller
  than the area it stands over), on a phone the whole area above the strip.

### Panel: `Panel` (K322)

Owner decision of 2026-12-30 (K321, step 3 of the rebuild), the first of the game parts. A titled section of a screen: the card a lobby, a side column, a recap or a settings screen is made of.

- **For:** a heading, a body and an optional foot on the kit's panel surface. `level` (1 to 6) is required: the page's outline decides, the kit never picks it. `label` names a panel that shows no heading (and the body while it scrolls, where the title is not a string). `aside` is one small thing at the heading's end (a count, a toggle). `look` is `card` (default), `inset` (the second ground) or `plain` (no frame, no ground: the frameless screen); `tone` is a season (`spring` to `winter`), the colour of the frame, the game gives the season and not a colour. `foot` is held at the panel's foot and never scrolls away. `leastRows` is passed to the body, which is a `ScrollBox` (the foot shadow, the thin scrollbar and the viewer's own row held at its edge are the kit's): a list in the body keeps that many rows in sight.
- **Where it stands:** in a fitted frame or on a plain page. Where the slot the page gives it is lower than its content the body scrolls inside the panel, is a Tab stop and a `role="region"` named by `label` or the title while it scrolls (`useScrollTabStop`). Where there is no slot (a plain page, no fit) the body is as high as its content and nothing scrolls. The panel reads no `--fit`, measures nothing and needs no height: the slot is the parent's (a grid cell, or a flex child with `min-height: 0`).
- **The project gives:** the title text, the body, the foot's buttons (`ActionButton`, `sk-btn`), `leastRows` where the body is a list, the season. Every sentence is the project's: the panel has no word of its own.
- **The options for a swap (K364):** each one's default is the block's own look, so a game that takes the block changes none of its words. `aria-label` names the section where that is not its heading; `titleId` is the heading's id; `titleLook="plain"` takes the caption's small, capital, muted look off the heading (the game gives it its own); `level` may be 1; `scroll={false}` makes the body a plain block that never scrolls and is no Tab stop (a named region as high as its content: where the slot is too low the content overflows, it does not scroll); `ref` is React 19's own prop and gives the section; `id`, `role`, `data-testid` and every other `section` attribute pass through.
- **The options of a website's inventory (K370, docs/ADOPT-v0.70.1.md):** each one's default is today's panel. `look="solid"` is the card with an opaque ground (`--sk-color-surface`, not the translucent card), for a panel that lies over other content. `band` is a strip from edge to edge above the head (an image or a colour; it brings its own text alternative) and `wash` is a picture or colour behind everything the panel holds (hidden from readers, takes no pointer); either one makes the panel clip at its rounded frame, so an image needs no `overflow` of the project's own. `--sk-panel-ground`, set on one panel by a class or a style, is the ground of the project's own for that panel alone (an opaque colour from the project's tokens; a panel inside it keeps its own ground). A panel with no `title`, an `aside` and a `label` is the place of a "more" link: no heading, the link at the head's end. Minimum space: a `band` is as high as the project makes it and takes no space from the body; a panel is never wider than the window at 412 px at a 32 px root font (`showcase/panelOptions.spec.ts`).
- **Watch for:** the heading breaks between words only (K365): a word wider than the panel stands over the panel's padding, so a project keeps its headings short; the panel does not lay out the screen (columns and the gaps between panels are the page's), is no dialog (no focus trap, no Escape: a layer is `dockedLayer()`'s) and does not fold open and shut (a disclosure is another part). The body needs no scroll box of the project's own; a list in it needs none either. A ranking inside a panel is `Ranking` with `scroll={false}`, so two boxes never scroll inside one another (K323).
- **Minimum space:** the head line, three lines of body or the list's least rows, and the foot (the buttons 44 px); the sweep's `shortBlocks` finds a panel that draws a head (a title or an aside) lower than 77 px, and one that draws none (a `label` only) lower than its three lines of body, 58 px. A slot lower than the least makes the panel overflow the slot (its rows never lie under the foot): the fit counts a panel as a part with its least rows.
- **Proof:** `src/react/Panel.test.tsx`, the blocks screen (`?screen=blocks`, every form, light and dark), `showcase/panel.spec.ts` (a plain page and a fitted frame, the own row held, axe) and, for each recording `showcase/recordings/panel-*.json`, `showcase/blockSix.spec.ts`: the six scales, a fitted frame and a plain page, root fonts of 16 and 32 px, no probe finding.

### Ranking: `Ranking` (K323)

Owner decision of 2026-12-30 (K321, step 3 of the rebuild). Standings, live placings and leaderboards: ranked rows where the viewer finds their own.

- **For:** rows in the server's order, each with the server's `place` (equal places show the same number, `null` none): the block never sorts, ranks or breaks a tie. `own` is the key of the viewer's row; it is marked (bold, a bar at its start) and is one row, never a copy. `form` is `list` (default: place, body, an optional trailing figure) or `table` (`placeHead`, `columns`, `renderCells`; the head stays at the top). `groups` put a labelled divider before a group's first row; `medals` rings the first three places (`--sk-medal-1` to `-3`); a row's `moved` sets the **moved-up mark**, a small triangle pointing up in the success colour at the start of the place cell (a shape, not the colour alone; K337), and `movedLabel` is its words for a reader of the screen ("Moved up", the project's text, in a visually hidden span in the place cell; none without it); a row's `out` sets a dimmed look; `split={2}` sets the rows down two columns where the list is 32 rem wide or more; `more` is a button after the last row; `empty` shows where there are no rows. A figure drops under the name where the list is narrower than 18 rem (a container query, no window size).
- **Where it stands:** in a fitted frame it is a `ScrollBox` (`leastRows`, default 3): the thin scrollbar, the foot shadow, the own row held at the box edge (and under the head in the table form) and a named Tab stop while it scrolls. With `scroll={false}` it is no box and shows every row, the own row marked at its place: inside a `Panel` (one box scrolls, never two inside one another) or on a plain scrolling page. On an other page (step B, docs/ADOPT-v0.71.0.md) a table wider than the page scrolls sideways inside the block's own box, a Tab stop while it does; the page never does. It reads no `--fit` and measures nothing.
- **The project gives:** the rows with their places, `own`, `label` (the list's name), `renderRow` and `renderFigure` (or the columns' heads and cells), the group labels, the `more` label and handler, the `empty` sentence. Every word is the project's.
- **The options for a swap (K364):** each one's default is the block's own look. A row's `attrs` (`data-*` marks such as a test id, `className` after the kit's classes, `title`, `id`) stand on the row; the kit's own marks stay the kit's. `placeText(row, index)` is the place cell's text ("#4", words for a place that is none; the default is the number); the block still never ranks. `names="ellipsis"` keeps a name on one line that ends in "..." (list form; default: it wraps). `dividerHidden` hides a group's label from a screen reader. A table takes `placeColumn={false}` (no place column; `placeHead` is then not shown) and a column's `className` for the game's width. `more` takes `expanded` (`aria-expanded`), `controls` (`aria-controls`), `className` and `data-testid`. A per-list custom property (a name's least width) is the game's on its own class: the block takes no `style`.
- **Watch for:** a long name wraps and does not cut (unless `names="ellipsis"`); the list form's place column is 2.5 rem wide, so `placeText` gives a short mark ("#4", "out"), and a word belongs in the table form (`placeColumn`) or in the body; the project does not add its own row copy under the list; a table's columns are equal, a project's own widths are not the kit's.
- **The held own row (K365):** while the own row is held at the foot of a list that scrolls, only whole rows stand above it: the kit draws out (`opacity: 0`, `data-sk-own-cut`) the previous rows that cross the line of its top less the shadow's band or lie under it, so the band lies over bare ground and covers no text; held at the head, a row cut by the box's edge is normal. The foot shadow is 12 % ink, eased out, and as wide as the rows (`--sk-scrollbar`, set on the box by `ScrollBox`: a game's own box with the class and no `ScrollBox` keeps the old shadow, as wide as the box). A game builds none of this, and a game's own hiding of the row above its held row is deleted when it takes the block.
- **Minimum space:** the least rows (3 × 36 px) and, in the table form, the head line (2.25 rem); the sweep's `shortBlocks` finds a ranking lower than 24 px. **The row pitch (K374):** a row is 36 px (`--sk-list-row-height`); a game that fits a screen may set a lower pitch on the block's class, and the row holds the 24 px target floor (`--sk-min-target`, K117, the dense list's pitch) whatever is set, so a fit-driven value (a compact recap at 31 px) is no finding and one below 24 px is cut up to 24.
- **Proof:** `src/react/Ranking.test.tsx`, the blocks screen (every form, light and dark), `showcase/ranking.spec.ts` (a fitted frame and a plain page, the own row held, the table head held, equal places, axe) and, for each recording `showcase/recordings/ranking-*.json`, `showcase/blockSix.spec.ts`.

### Podium: `Podium` (K324)

Owner decision of 2026-12-30 (K321, step 3 of the rebuild). The part of a result that says who won: the top three on steps, a row of winners, the prizes. The list of all placings is `Ranking`, the card around any part `Panel`, the composition is the game's own page (a column of these blocks in `DockedScreen otherPage`).

- **For:** `placed`, up to three `{ key, place, name, figure?, note? }` in the server's order with the server's places: the block never sorts, ranks or breaks a tie, never pads to three, shows no fourth and stands equal places on the same step. `form="steps"` (default) is the podium, the first in the middle on the highest step (the visual order second, first, third is CSS's, the DOM order is the place order); `form="rows"` is a column of rows, and the steps form turns to it by itself where the block is narrower than 24 rem (a container query on its own width, never the window's). `own` marks the viewer's step (`data-sk-viewer`, never the kit's `data-sk-own`, which a scroll box holds at its edge and grounds: a podium in a framed body would take that row treatment; a bar in the accent colour, the figure laughs once, not under reduced motion). `winners` is a row of figures with the name under each and, with `more`, a button after them; `prizes` are plaques (a figure, a label, the holder, a state text) that share the width there is.
- **Where it stands:** anywhere: no scroll box, no measuring. The step heights are tokens (`--sk-podium-h-1`, `-2`, `-3` at 1, 0.75 and 0.6 of `--sk-podium-base`, which is `--fit` times 4 rem), set on the block so they see the fit root's `--fit`; on a plain page, where there is none, the base is 4 rem. A game restyles them by setting the tokens on the block's class.
- **The project gives:** the places and names, the figure (its art: the block draws none), the note, the `label` (the list's name), the `more` label and handler, the prize and state words. Every word is the project's.
- **The options for a swap (K364):** each one's default is the block's own look. A step's, winner's and prize's `attrs` (as `Ranking`'s row: `data-*`, `className`, `title`, `id`); a placed player's `tone` (a season: in the steps form the step's block is in that season's colour with the kit's on-season text; in the rows form, which is the steps form's own form below 24 rem of the block's width (a phone), the place is a chip in that colour with the same text, K375); a `name` that is markup (a kept first ten characters, a tooltip); `cheer={false}` (the viewer's figure does not laugh); the winners' `more` with `expanded`, `controls`, `className`, `data-testid`. The step heights are the game's: set `--sk-podium-h-1`, `-2`, `-3` (or `--sk-podium-base` for all three) on the class it gives the block; the kit's tokens have no specificity (`:where`), so no selector has to win.
- **Watch for:** a name wraps and is not cut; the block has no headline, proof or next button (the frame's); the winners' overlay "+N more" is a `Ranking` in a `Panel` through `dockedLayer()` the project opens, not part of the block; no confetti or ceremony.
- **Minimum space:** the rows form, three rows of 36 px; the steps form is always higher. The sweep's `shortBlocks` finds a podium lower than 24 px; the row holds the 24 px floor as the ranking does (K374).
- **Proof:** `src/react/Podium.test.tsx`, the blocks screen (every form, light and dark), `showcase/podium.spec.ts` (the order of the steps, ties, no padding, rows where narrow, the heights with and without a fit, axe) and, for each recording `showcase/recordings/podium-*.json`, `showcase/blockSix.spec.ts`.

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
  ground, radius, shadow or side padding. A bare panel is the kit's frameless look.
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
website's VPS was decided on 2026-11-22). Every game has its own `ops/install.sh` (the kit has none) and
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
| **The four seasons**            | Spring, Summer, Autumn and Winter: the four tokens, each with a colour the website owns (`--sk-color-spring` … `winter` in tokens.css, K3; the website's `docs/DESIGN.md`, "Token colours").                                         |
| **Season**                      | The token with the highest current reward, in lower case (`spring` … `winter`) (website `docs/GAME-INTEGRATION.md`, "Season feed").                                                                                                  |
| **Season feed**                 | The website's public `GET /api/public/season`: `inSeason` and the `halvingDays`, read server to server through `seasonFeedReader` (website `docs/GAME-INTEGRATION.md` §6; K34).                                                      |
| **Website mode and standalone** | Two kinds of install: website (embedded in the website, players sign in with their website account) and standalone (the game's own accounts) (Bingo's `docs/PRIVACY-DATA.md`).                                                       |
| **Slug**                        | A game's short name in lower case, digits and single hyphens; it makes its path `/games/<slug>/` (website `docs/ADDING-A-GAME.md`).                                                                                                  |
| **Open rounds**                 | The optional page a game serves at `/games/<slug>/api/public/open-rounds`, which the website reads to list rounds open for sign-up (website `docs/OPEN-ROUNDS.md`; the kit's `openRoundsPage`).                                      |
| **The dock**                    | The chat under a game's screen: a strip on a desktop, a bar with a sheet on a phone (`DockedScreen`, dock.css).                                                                                                                      |
| **The call slot**               | The place in the dock reserved for the website's call view (K6, K44; call.css).                                                                                                                                                      |
