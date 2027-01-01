# How to check the kit

The exact command for every check and helper the kit uses, so a session does not have to work them out
(K156, owner decision of 2026-12-09). **Read this sheet before the first check of every task.** Whenever a
check had to be searched, guessed or retried, write the way that worked into this sheet in the same commit.
A run that searches for something this sheet already answers shows a defect of the sheet: fix the sheet.

What runs where is HANDBOOK [Check tiers](HANDBOOK.md#check-tiers-since-v0560-k150) (K150): locally only
the first group below; the full checks run on GitHub. A command that changes state is one command (the
command guard blocks a chain of them, CLAUDE.md "Command guard"); read-only commands may be chained. Long output goes to a file under
`logs/` (git-ignored) with `> logs/<name>.log 2>&1`, and only its failing part is read (grep or tail).

Each entry: the command; **when** to use it; what it **touches**; rough **time**; where the **output**
goes and how to read a **failure**; and its status: "verified <date>" (run as written that day, on the
owner's Windows PC under Git Bash) or "not yet verified".

## Every change, locally

**Lint the touched files**

    pnpm exec eslint <files> --max-warnings 0

When: every change to `.ts`, `.tsx`, `.mjs` or `.js`. Touches: nothing. Time: a few seconds. Output: silent
when clean; a failure names file:line and the rule (file about 300 lines (a guide: a longer file says why in its first line, HANDBOOK), function ≤ 60, complexity ≤ 12 are
rules here too). Verified 2026-12-09.

**Format check of the touched files**

    pnpm exec prettier --check <files>

When: every change, Markdown included. Touches: nothing. Time: a few seconds. Fix with
`pnpm exec prettier --write <files>` (the pre-commit hook runs the same on staged files). Output: "All
matched files use Prettier code style!" or the files that differ. Verified 2026-12-09.

**Typecheck**

    pnpm typecheck

When: every change to TypeScript. Touches: nothing. Time: under a minute. Output: only the `tsc` line when
clean; a failure is `file(line,col): error TS…`. Verified 2026-12-09.

**The fast tests of one file or a few**

    pnpm exec vitest run <test files> --reporter=dot

When: every change, the test files of what changed. Find them first (Glob `src/**/<name>*.test.ts` and
`tests/*.test.ts`): a test does not always share its source file's name (the figure's drawing is tested in
`src/figure.test.ts`, there is no `src/figureSvg.test.ts`; vitest then says "No test files found"). Touches:
nothing; tests never write the development database (K125). Time: seconds (two files, 106 tests: 4 s).
Output: one dot per test; a failure prints the test, the expected and the received value. Verified
2026-12-09. The full run with coverage (`pnpm test`) is GitHub's (`verify`), never local.

When `verify` fails only on the coverage threshold, the log gives the total and not the lines. Find them
with the tests of the changed files:
`pnpm exec vitest run <test files> --coverage --coverage.include=<changed source files> --coverage.reporter=json --coverage.reportsDirectory=logs/cov --reporter=dot`,
then list the zero counts of `b` (branches, with their line in `branchMap`) in
`logs/cov/coverage-final.json`. Verified 2026-12-14.

**The repo-level tests and the whole-tree lint, once per chain**

Run alone: next to other test files on a busy PC a worker can time out on its start ("Failed to start forks worker") and `tests/command-guard.test.ts` and the font-floor tests in `tests/fit-floors.test.ts` hit their 5 s; that is load, not a failure (run the files again by themselves).

    pnpm exec vitest run tests --reporter=dot

When: once at the end of a chain of pieces, before the first push of a release: the per-file runs above miss
what a rule elsewhere pins (a CSS property list, a workflow, a config). Touches: nothing. Time: about 30 s.
The whole-tree `pnpm exec eslint .` is CI's (`verify`): run on this PC it also reads the git-ignored `logs/`
and `.claude/worktrees/` and reports thousands of lines that are not the repository's; lint the touched files
and any new config file (`pnpm exec eslint <file>`) instead. Verified 2026-12-09.

**The build**

    pnpm build

When: before every report, and in every change to `src/` (`dist/` is committed; CI fails where it differs
from the source). Touches: `dist/`. Time: under a minute. Output: only the `tsc` line when clean. Verified
2026-12-09.

**The delivery proof** (K171, a release): two scratch consumers in the scratch folder, each a `package.json`
with `"type": "module"` and `"@seasonal/kit": "github:weudlll-cyber/seasonal-kit#<full sha of the pushed
commit>"` beside `react`, `@playwright/test` and `vite` from their ranges. Install with
`npm --prefix <folder> install --ignore-scripts` and `pnpm --dir <folder> install --ignore-scripts
--ignore-workspace`. In each, run a script that imports what the version added (`env -C <folder> node
proof.mjs`) and typecheck with the kit's compiler: `env -C <folder> node <kit>/node_modules/typescript/bin/tsc
--noEmit --strict --module nodenext --moduleResolution nodenext --target es2022 --skipLibCheck proof.ts`.
Record it in DELIVERY.md and delete the folders. Time: about 3 minutes. Verified 2026-12-14.

**Lines before and after a release** (source hygiene): git's own count against the empty tree, one command per
side: `git diff --shortstat 4b825dc642cb6eb9a060e54bf8d69288fbee4904 <commit> -- src css showcase
":(exclude)*.test.ts" ":(exclude)*.test.tsx" ":(exclude)*.spec.ts"`, and for tests `-- tests "*.test.ts"
"*.test.tsx" "*.spec.ts"`. A script that runs `git show` per file is too slow on this PC. Verified 2026-12-14.

**A new jsdom and the leak test**: `src/react/leaks.test.tsx` counts timers; jsdom sets its own since 31.2.0
(left out by its stack). To find who set a timer or listener, log `new Error().stack` in a temporary spy and run
with `-t <part name>`. Verified 2026-12-14.

**The dependency audit** (K132)

    pnpm audit --audit-level high

When: before a task's first push and after every red security job; fix what it reports in the same push.
Touches: nothing (asks the registry). Time: about 10 s. Output: "No known vulnerabilities found" or the
advisories. Verified 2026-12-09.

**One browser spec in one browser**

    pnpm exec playwright test showcase/<name>.spec.ts --reporter=dot

When: only when the change touches what that spec checks; never the whole suite locally. Touches: builds the
showcase into `showcase/dist/` and serves it on port 4317 (`strictPort`: a preview still running on 4317
stops it; on Windows its Vite child outlives a stopped task, so find the process on the port and stop it
by its PID). Chromium only (`playwright.config.ts`). Time: about a minute. Output: a failure prints the
assertion and the spec line; its trace and pictures go to `test-results/` (git-ignored). Verified 2026-12-09.

A change to the fit or the view marks reaches every spec that sets `html { font-size }` by a style tag
(`resultBox`, `sheet`, `strip`, `testing`): since v0.60.0 the marks follow such a font, so those specs are
the phone layout at 32 px. Run them with the change (`pnpm exec playwright test showcase/resultBox.spec.ts
showcase/sheet.spec.ts showcase/strip.spec.ts showcase/testing.spec.ts --reporter=dot`) before the first push.

If Playwright's server stops with "Found another Vite preview process for this project (PID n)" and nothing
listens on 4317 (`netstat -ano -p tcp > logs/netstat.txt`, then search the file for `:4317`), the lock is stale
(Windows reuses the PID for another process): delete the lock file under `node_modules/.vite/lock/` and run again.
Verified 2026-12-09.

The fit's proof (K168) is left out of every run unless `SK_FIT_PROOF` is set; one command, as Git Bash takes a
prefixed variable:

    SK_FIT_PROOF=1 pnpm exec playwright test showcase/fitGuarantee --reporter=dot > logs/fit-proof.log 2>&1

When: only when the fit, the view marks, the bars or the dock change; GitHub's sweep workflow (job `fit`) and the
nightly run it. Time: under a minute (23 windows, 7 workers). Output: read the log's tail, `grep` it for
`Expected` and `Received`. Verified 2026-12-09. The name `showcase/fitGuarantee` is a filter that takes both files, `fitGuarantee.spec.ts` and `fitGuaranteeFill.spec.ts` (v0.60.2). A debugging spec that prints boxes in the page is the fastest way to
see why a fit chose a scale: write one in `showcase/`, run it with `--reporter=line`, delete it.

**Least rows and whole items in list boxes** (`src/leastRows.ts`, `src/wholeItems.ts`, `src/placingRows.ts`,
`css/scroll-box.css`): `pnpm exec vitest run src/wholeItems.test.ts src/leastRows.test.ts --reporter=dot` and
the spec `showcase/scroll-box.spec.ts` (about half a minute). A test that moves rows needs a box that scrolls at its
window (`data-sk-scrolls="true"`; at 1280 x 630 `#even` does not) and an offset that is not one row high, or it
passes without the code doing anything. Verified 2026-12-13.

**A played match of each game against the kit branch** (K172, a release that can alter a screen): clones and
pointing as for the sweeps below, then one `playMatch` script per game in the clone's `e2e/`, never pushed. Bingo
has a demo match (`POST /api/v1/dev/demo-match`, about 8 min per run of three windows). Cases has none: drive a show
as its journeys do (`e2e/helpers.ts`). Mini Games has none: a Quick Test on its website preview (`pnpm
preview:website`; in the clone move the ports 3965 and 4410, take out `startDevPostgres()`, and set `DATABASE_URL`
to a scratch PostgreSQL, so an owner's preview and its `smg_preview` database stay untouched). Run one game at a
time: beside a running match the preview's server did not answer within its 90 s. Verified 2026-12-13.
Pictures without a match (verified 2026-12-17): Cases `e2e/ownerScreens.spec.ts` (project `screens`, `SK_SHOTS`);
Bingo `pnpm preview` then `pnpm preview-matches` (two matches held between rounds) - in the clone move
`previewPort` and `gamePort` in `package.json`, drop the `createdb` line of `e2e/previewStart.mjs` and point
`e2e/previewConfig.mjs` at a scratch PostgreSQL. A stopped preview's task leaves its node processes: end them
by the PIDs on your own ports.
**A pinned own row in the real games** (verified 2026-12-18, v0.66.6): the copy shows only while the row is out of
sight. Bingo: a scratch PostgreSQL (`docker run -d --name sk-scratch-pg-sbr -e POSTGRES_USER=sbr -e
POSTGRES_PASSWORD=scratch -e POSTGRES_DB=sbr_preview -p 127.0.0.1:5499:5432 postgres:16-alpine`), `env
SBR_PREVIEW_DATABASE_URL=postgres://sbr:scratch@127.0.0.1:5499/sbr_preview pnpm preview` in the clone (ports in its
`package.json` `seasonalKit.previewPort` and `gamePort`; `createdb` line out), then `pnpm preview-matches`, which
takes a minute and holds "Preview: you play" (the member leads, no copy) and "Preview: you watch" (the member is cut,
last in the standings: the copy shows). Sign in at `/login?next=%2Fgames%2Fbingo%2Fauth%2Fwebsite` without `as=`
(that is the match's member), open `#/match/<code>`. To try a kit change without a restart: repack to a new folder
(`pnpm pack --pack-destination`; a same-named tarball in the same folder is not read again), change the override,
`pnpm install --no-frozen-lockfile --ignore-scripts`, and `pnpm --filter @sbr/web exec vite build --mode
development`: the running server serves the new `dist`. Mini Games: `env SMG_PREVIEW_PORT=… SMG_PREVIEW_SERVER_PORT=…
SMG_PREVIEW_DB=… DATABASE_URL=<scratch>/<db> pnpm preview:website` (an existing variable beats `dev.env`; take
`startDevPostgres();` out of `apps/server/tools/previewWebsite.ts`), sign in as `&as=1001`, `POST
/games/mini-games/api/v1/dev/quicktest` with `bots: 40` (the most is 50) from that member's context with the CSRF
token of `GET api/v1/session`; the running round's ranking has the copy. `netstat -ano -p tcp -n` goes to a file
(read it with a search), never to the screen. Stop a preview by its PID: `taskkill //PID <n> //T //F`. A new custom property a game sets for the kit's CSS to read
goes into `setByGames` of tests/css-vars.test.ts (`vitest run tests` finds it, the first run of v0.66.6 did).
Measuring list rows in a running game: a row still rising or gliding reads as cut, so switch animations and
transitions off while measuring. To find a box that two parties keep scrolling, count its `scroll` events while
nothing changes, and leave your own walk's scrolls out. A picture page of a long match is over GitHub's 100 MB a
file (Bingo: 406 MB): write its pictures out as files beside the HTML and push them on an orphan branch
`shots/<date>-<topic>` from a repository of its own in the scratch folder. Verified 2026-12-13. Since v0.63.1
each clone also needs `"seasonalKit"` in its `package.json` and `buildStamp('<game>')` in its web client's Vite
`plugins` (a comment names `themeInit()` too: edit the list itself), and only for the side whose kit exports it.
A second run into the same `SK_PLAY_OUT` compares with the first and fails on NEW findings, so give each side its
own folder. Two demo matches of the same code differ (Bingo: 27 NEW): judge a NEW finding by what the branch can
reach, not by its count. Verified 2026-12-14.

**A game's finding about a fitted screen** (verified 2026-12-18): install the `pnpm pack` tarball in a scratch
clone, then copy `dist/` and `css/` over the installed package after each build and delete
`apps/web/node_modules/.vite`. Compare the root's `data-sk-fit-scale` after a load, after a 1 px resize and after
scrolling the lists: the three must agree. To see why a scale was taken, log `used` and `room` in the installed
`dist/fitSettle.js`. An old tarball's `dist/` for a comparison: unpack it with `tar --force-local` (a `C:/` path
is read as a host name otherwise). Scratch copies of rows that only a new kit hides spoil an old kit's numbers.

**Screens alone, with the branch's probe** (a branch that changes both the screens and `src/testing`): the
released kit's test tools name findings differently, so compare two tarballs. Side B is `pnpm pack` of the
branch; side A is that package unpacked, the `dist/` files of the screen change put back from the release tag
(`git show vX.Y.Z:dist/<file>`), and packed again. Give both runs the same `SK_PLAY_OUT`. A dirty scratch clone's
build badge says `-dirty`; a game's own check that compares the exact commit needs `SK_BUILD_COMMIT`.
Verified 2026-12-14.

**Checking that a change leaves every screen as it was**: the installed kit's `dist/testing/sweep.js` in a scratch
clone of Mini Games and of Cases, patched to walk the owner's three windows only, to take a picture of every
look and to write each fitted root's `data-sk-fit-scale` to a file; run it on the old and the new kit and compare
the scales per screen and width, as sorted lists (the look's number in a file name can swap between parallel
workers). The pictures cannot be compared byte by byte: 112 of 170 differ in animation or random content. A
screen with random content (Mini Games `result`, Cases `ceremony` at 390) varies by 0.01 to 0.04 or 0.6 against 1 from one run to
the next **on the old kit too**: run the old kit twice before calling a difference a change. A Vite cache in
`apps/web/node_modules/.vite` serves the kit of the run before: delete it after installing another tarball;
`pnpm install --force` does not replace an installed copy of the same file name (delete its folder in
`node_modules/.pnpm` first). Mini Games' and Cases' test ports and database need edits in a scratch clone while the
owner's own tests run (`e2e/testStack.ts`, `e2e/*.ts`). Verified 2026-12-15.

**The final check of a change to a screen at the owner's three windows (v0.67.6)**: each game's own picture runner
in a fresh scratch clone installed with `--ignore-scripts` (Bingo `review-pictures --kit <unpacked package dir>`,
Cases `review:pictures --scratch --kit <tgz>`, Mini Games' and the website's the same way), once on the last kit
before the change and once on the build, at ports of your own: Cases' default 3801 is the owner's own server
(`--port 5601`), and Mini Games' review tool rewrites the kit override and the lockfile: in the scratch clone, run
`git checkout -- pnpm-workspace.yaml package.json pnpm-lock.yaml` before every run, or pnpm stops on a duplicate key.
A first Cases run can time out at 60 s on the server's start: run it again. Run two chains at most at once. Then
compare the two folders with the kit's `compareImages` and look at every differing picture whose difference is
not run-to-run data (clock, codes, order). A mask or a fade is judged on a pixel picture (the showcase spec
decodes a screenshot in a page of its own) and by eye at full size, not on a computed style alone.

**What one style write restyles** (a property on `<html>` against a narrower one): the same trace's
`UpdateLayoutTree` element count between `console.timeStamp` marks, on a page whose elements use `var()`:
without it Chrome restyles next to nothing and the write looks free. Verified 2026-12-14.

**After any change to the fit** (its search too): `pnpm exec vitest run src --reporter=dot`, not only the
fit's own tests (screens in `src/react/` read the scale), and `showcase/testing.spec.ts`, which builds a
page from a list of `dist/` modules of its own: a new fit module goes on that list. Verified 2026-12-14
(both were red on GitHub).

**After any change to the dock, the result frame or a scroll box**: the browser files
`showcase/dockSign`, `resultBox`, `resultColumn`, `scroll-box` and `stopPoints` `.spec.ts`; the result
guarantees at a 32 px root font fail on a few px that the unit tests cannot see. Do not run Vitest and
Playwright at the same time here: Vitest's workers time out. Verified 2026-12-14.

**What a painted frame shows** is read in a `ResizeObserver` made anew in each frame's callback
(`showcase/scroll-box.spec.ts`): a task queued from the frame can run before anything is painted and
reports frames nobody saw. **A "ResizeObserver loop" notice** names no element: wrap `ResizeObserver`
in an init script, keep each observed element's size at its last delivery and print those that differ
when the error fires. Verified 2026-12-14.

**The three games' sweeps against the kit branch (before a release that changes the fit or the probe; owner decision
of 2026-12-11)**

Clone Bingo, Mini Games and Cases, each on the branch its latest order works on (`git branch -r
--sort=-committerdate`; 2026-12-16: `fix/owner-answers-2026-12-15`, `fix/nightly-1216`, `fix/sc-n67`), into a scratch folder outside every repository, `pnpm install
--frozen-lockfile --ignore-scripts`, then point each at the kit: `pnpm build` and `pnpm pack --pack-destination
<scratch>/pack` here, and in each clone's `pnpm-workspace.yaml` under `overrides:` the line `'@seasonal/kit':
file:<scratch>/pack/seasonal-kit-<version>.tgz`, then `pnpm install --no-frozen-lockfile --ignore-scripts` (`--force`
after a repack). The workspace-root `pnpm add` does not reach the packages. Change nothing else in a game.

| Game       | Command (one at a time per game, the two others may run beside it)                                                                                                                                              | Time         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Mini Games | `env SMG_SWEEP=1 PLAYWRIGHT_HTML_OPEN=never pnpm --dir <clone> sweep --reporter=list` (without `SMG_SWEEP=1` it finds no test)                                                                                  | 1.1 to 1.7 h |
| Bingo      | `env PLAYWRIGHT_HTML_OPEN=never pnpm --dir <clone> sweep --reporter=list`; narrow with `SBR_SWEEP_SCREENS`, `SBR_SWEEP_SIZES`, `SBR_SWEEP_FONTS`, `SBR_FIT_TAG`; findings in `reports/logs/<tag>-kit-sweep.log` | 1.5 to 2.5 h |
| Cases      | `pnpm --dir <clone> sweep`; its test ports 3980, 5480, 3990, 5485 are held by a developer's own servers: change them in the scratch clone's `e2e/` only                                                         | 0.8 h        |

Both default runs walk 16 px and 32 px; split a count by the font in each finding's line. Two sweeps at once load the
machine (a Seasonal Target look timed out, and Bingo showed findings that a narrowed re-run did not): re-run what
differs from the baseline narrowed before calling it a kit cause. A kit finding is traced with a spec in the clone's
`e2e/` that prints the element chain (`display`, `height`, `overflow`, `data-sk-fit*`) of the root and counts the
page's `ResizeObserver` deliveries by the stack that built them (wrap `window.ResizeObserver` in
`addInitScript`); delete it and the clones afterwards.

**Only the owner's windows, or one screen** (the larger test of a release, K182): in the scratch clone's installed
`dist/testing/sweep.js`, replace `options.sizes` at the head of `sweep` with the three windows and write a
`page.screenshot` per look; a `pnpm install --force` after a repack undoes it. A spec outside a game's sweep
config (Bingo's `testMatch` names `fitAudit.spec` only: "No tests found") needs a scratch config of its own that
spreads that config and names the spec. A kit package built before the last change still has the old probe:
repack before reading its findings. Verified 2026-12-15.

**The browser specs own page.** A fit module that another one imports is listed in showcase/shipped.ts
FIT_MODULES, before its importer, and its top-level names are unlike every other listed module names: they
are joined into one script. tests/shipped-script.test.ts tells a doubled name in a second; a missing module
shows as fit specs that never set data-sk-fit-scale. WebKit on Windows: wholeFirst 1024x600 frame 0 fails
on an unchanged master too.

**A game's screens with an unreleased kit** (K156, worked out 2026-12-16). In a scratch clone as above:
the tarball override in `pnpm-workspace.yaml`, `install --force` after every repack (the version number does not
change), then `pnpm build` in Bingo (its website spec serves the built web app).

- **A database of your own**, never a `*-dev-*` container: `docker run -d --rm --name <name> -e POSTGRES_USER=<u>
-e POSTGRES_PASSWORD=<p> -e POSTGRES_DB=<d> -p 127.0.0.1:<port>:5432 postgres:17-alpine`. Bingo takes it by
  environment (`SBR_E2E_DATABASE_URL`, and `SBR_E2E_GAME_PORT`, `SBR_E2E_SMTP_HOST`, `SBR_E2E_SMTP_PORT`,
  `SBR_E2E_MAILPIT_URL`, the last three a closed port where no mail is read). Mini Games reads
  its own `ops/.env.dev.example` (set `SMG_DEV_POSTGRES_PORT`), and its `apps/server/tools/database.ts`
  `startDevPostgres` is emptied in the clone so it starts no container. Stop your container afterwards.
- **Ports** that a developer's servers hold are moved in the clone's `e2e/` only; never stop those servers.
- **A spec of your own** lives in the clone's `e2e/` and runs with `--project=chromium --no-deps` (Mini Games,
  Cases) or a scratch config that names it (Bingo). Cases' layout spec is in the project `screens`
  (`e2e/screens.spec.ts`), narrowed by `SK_SWEEP_CHECKS` and `SK_SWEEP_ONLY`.
- **Ports written outside the one list** (2026-12-16): Mini Games' test host page has its own `PORT` in
  `e2e/host-page/server.ts`; Bingo's client port is `CLIENT_URL` in `e2e/devStack.ts` (no environment
  variable). A fresh PostgreSQL container refuses connections for some seconds: wait before the run. Cases'
  `chromium` project runs only the files its `testMatch` names.
- **A red job with `429` or `authentication required` from `auth.docker.io`** is Docker Hub's limit on the
  runner: some image is still named there. Name it at `mirror.gcr.io` (K191; an official image under
  `library/`), after asking the mirror for the same digest
  (`docker manifest inspect mirror.gcr.io/library/<name>@sha256:…`).
- **The release-image proof** runs on no pull request: push a tag `sk-test-image-<what>` on the branch,
  watch the run `Release image test`, delete the tag.
- **Without `--project=chromium`** a game's config runs all three browsers, and each writes the same picture
  names over the last one's. A run stopped by hand leaves its servers on the ports: find them by port, check
  that they started with your run, and stop those process ids only.
- **One changed script or sheet** can be copied over the file in the clone's installed kit
  (`node_modules/.pnpm/@seasonal+kit@file…`) with `cp --remove-destination` (the installed file is a link into the
  store), then delete `apps/web/node_modules/.vite`: no repack for a try.
- **An older Safari** (before 17.4): `playwright-core@1.38.1` in a folder of its own, with
  `PLAYWRIGHT_BROWSERS_PATH` there, installs WebKit 17.0.

**A Bingo match held at a state, at the three windows** (verified 2026-12-17): a spec of one's own in the clone's
`e2e/` with `./realGame.js`'s helpers (`hostMatch` with `pause: 'host'`, `fast: true`, `fillAndStart`,
`drawNext`), one context per window signed in as `player-1` to `-3`, run with `env SBR_E2E_DATABASE_URL=…
SBR_E2E_SMTP_HOST=127.0.0.1 SBR_E2E_SMTP_PORT=1 SBR_E2E_BROWSER=chromium pnpm --dir <clone> exec playwright
test -c e2e/playwright.config.ts <name> --project=chromium --no-deps`. About 3 minutes to the first pause, 8 to
the result. The recap cards rotate and all stand in the page: step with `interlude-next` until the card you want
is visible. Windows reserves some port ranges (55432 was refused): take 45432.

**A part a game adopts, tried in Cases and Mini Games** (verified 2026-12-17): Cases' stage comes from
`e2e/ownerScreens.spec.ts` (`SK_SCREENS=stage-player`, about 1 min; no database). Always give
`--global-timeout=420000`: a page whose main thread loops never fails by itself. For Mind Games' table: a
scratch spec with `mindQuickTest`, `startRound` and `roundOpen` (`e2e/mindGames.ts`, `e2e/play.ts`), a
PostgreSQL of your own on 45432, `SMG_DEV_POSTGRES_PORT` and an emptied `startDevPostgres`. A stopped run
leaves four servers on the game's test ports: find them with `Get-NetTCPConnection`, check their command
line names your clone, and stop those ids.

**Specs run under the website's policy** (v0.64.6): take `test` and `expect` from `./csp.js`, not from
`@playwright/test`. A failure "no violation of the website policy" whose line is a `__spec__` page or names
no file is a style the spec itself writes (`setAttribute('style')`, `innerHTML` with `style=`): write it
through `el.style` or a class with `addStyleTag`; a shipped file in the line is a fault. A spec's
`page.setContent` and `addStyleTag` are served as files by the fixture. Verified 2026-12-17.

**The showcase to look at**

    pnpm showcase

When: to look at a part by hand, not as a check. Touches: a Vite dev server (it prints its address; open
`localhost`, not `127.0.0.1`: it listens on IPv6). Time: runs until stopped; stop only this process.
Verified 2026-12-14.

**The played match (sk-play, K172)**

    pnpm exec playwright test showcase/play.spec.ts --reporter=dot

When: a change to `src/testing/play*.ts` or to the probe. Touches: the showcase on port 4317; writes
its report into a temp folder that it deletes. Time: under a minute. Its unit tests:
`pnpm exec vitest run src/testing/playLoop.test.ts src/testing/play.test.ts --reporter=dot` (the
rhythm runs on a fake clock). The reusable workflow `.github/workflows/play.yml` cannot run locally;
a branch proves it with a one-off caller on `push`, removed before the merge (v0.61.0). Verified
2026-12-12.

**The comparison with the previous run** (K175). Every run of a game's match prints it and writes
`compare.md` into the run's folder; a NEW finding fails the run. It compares with the last run on the
same branch in the same folder, so keep `SK_PLAY_OUT` for both runs: to compare against a release,
run the released kit first, then the branch, on the same branch of the game's clone. Verified
2026-12-13 (unit tests).

**Against a release that writes no history** (v0.62.1 and older): play the released kit and the branch into two
folders, then give `compareRuns` of `dist/testing/playCompare.js` the released `findings.json` and the branch's
`history/<branch>.json`. Drop the released sign rule's ` (rest|mid|end)` from its texts first. Mini Games writes one
folder per mini game, and each is compared alone. Two runs of a game do not play the same match (draws,
standings, who is where), so a NEW or GONE finding on a row of a list, or a different fit scale, is not a change of
the kit until the same state shows it on both. Verified 2026-12-13.

**A played match of a game, for its numbers.** Run the game's own `e2e/play.spec.ts` (Bingo and Mini Games:
`-c e2e/play.config.ts`; Cases: `-c e2e/playwright.config.ts --project=play`), never a script of your own:
only theirs passes their `declared`, and without it the decided sizes come out as findings (v0.62.0's 255
`textSizes` were that). `SK_PLAY_PART=1/3` is the first window alone. Verified 2026-12-13.

**Slow slices: the probe or the machine?** A single element read over 50 ms is rarely the probe's work. Time a
fixed 10 ms loop 3000 times in a blank headless page at the same moment: what goes over 50 ms there is the
machine. Also time a forced layout where a slice resumes, to tell the game's own waiting restyle apart.
Verified 2026-12-13.

**What a probe pass costs** (BACKLOG 167): time the released and the new in-page source
(`passSource('{}')` of `dist/testing/playProbe.js`; the released one from its packed tarball unpacked into
`logs/`) in turn on the same page, on `pnpm showcase:build` with `pnpm exec vite preview --config
showcase/vite.config.ts`. Times taken one run after the other are not comparable while other work runs on
the machine (the same match: 12 and 20 minutes). Stopping the preview's task can leave its Vite process on
port 4317: find it and end it by its id. In a match, two passes run back to back disturb each other (the first
scrolls the lists): rotate the order and compare totals, never one look. A change to what a rule measures first
is proven on a game, not on the unit tests alone (an SVG gradient stop threw only there). Verified 2026-12-13.

**A loaded machine** (other sessions' builds and browser runs): unit-test workers fail to start (`Failed
to start forks worker`; run with `--maxWorkers=3 --testTimeout=30000`), ESLint over `src` passes 300 s
(lint the changed folder), a commit's pre-commit hook can pass 300 s (give the call 10 minutes), and a browser
spec that counts on wall time can fail. Verified 2026-12-13.

## Limits and restarts (state of 2027-01-01, K345)

Counted for 2026-12-25 to 2026-12-31. **On GitHub:** 137 runs of the kit ended red or cancelled; none of their
jobs hit a time limit (no "exceeded the maximum execution time", no step timeout). The red ones were findings
(a red `verify`, an osv-scanner alert, a gate); 34 runs were cancelled, 32 of them by the next push to the same
branch (the concurrency group), 2 `Browsers` runs by hand. **On this PC** (the session logs of the week; each case
shows two or three times in a log, the counts are cases):

| What ran                                                            | Limit                  | Normally alone | Loaded PC        | Cases | What was done                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------- | ---------------------- | -------------- | ---------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The pre-commit hook's `vitest related`, a worker starting           | 60 s (vitest's own)    | 2 to 5 s       | 26 to 46 s each  | ~25   | Fifteen starting together was the load (K345); then three beside the lint and the docker scan still hit it twice, so the tests run alone after them with one worker (`lefthook.yml`, K348). The commit was started again each time (about 20 restarts) |
| A unit test without a limit of its own                              | 5 s (vitest default)   | 1 to 4 s       | 5.4 to 14 s      | ~10   | `tests/inline-style.test.ts` 20 s, `tests/gate-bin.test.ts` usage test 30 s                                                                                                                                                                            |
| `tests/quality-gates.test.ts`, the config with the sonarjs block    | 60 s                   | 20 to 30 s     | 70 s             | 3     | 150 s                                                                                                                                                                                                                                                  |
| `tests/gate-bin.test.ts`, sonarjs on head and base of a scratch app | 180 s                  | 2 to 4 min     | 4 min and more   | 2     | Runs where `CI` is set (GitHub) only: a run over 5 minutes is GitHub's                                                                                                                                                                                 |
| A tool call (Bash) that ran past its 10 minutes                     | 600 s                  | –              | –                | ~12   | Each was a heavy run that belongs on GitHub (the whole `tests/` folder, the GitHub scan of 137 runs, a sonarjs run): moved there, below                                                                                                                |
| `sk-gate sonarjs` on a game's whole tree (Mini Games)               | 20 min, now 10 min     | 1 min (CI)     | 7 to 15 min      | 3     | Not fixed in v0.69.1: next/v0.70.0, run on GitHub                                                                                                                                                                                                      |
| The page at rest: `data-sk-fit-pending` read until it goes          | the spec's 5 s to 10 s | 0.3 s          | never (40 reads) | 1     | A fault of the page, not a limit: Mini Games' result at 1280 x 720, `src/leastRows.ts:99-103`, fixed by K342                                                                                                                                           |

**Where a run goes.** Locally only what changed: the eslint, prettier and unit tests of the touched files
(`pnpm exec vitest related <files>`), the typecheck. Everything that takes more than 5 minutes there is
GitHub's: the whole `tests/` folder and the coverage (`verify`), the picture sets and the sweep (`Sweep`,
`Browsers` by `gh workflow run Browsers --ref <branch>`), the played matches (`Play proof`), the whole-repo gates (the
`gate` jobs of `CI`), and a search for a cause over another repository (a workflow on a checkout of that repository,
read only). Never two heavy commands at once in one window: a commit hook and a second run together took 15 minutes
where the hook alone takes 3.

## On GitHub

**Waiting for the pull request's checks**

    gh pr checks <n> --watch

When: once at the end of a chain and before every merge, never between pieces. Right after the first push
it can answer "no checks reported": run it once more, the runs start a few seconds later. Output: the job
table until every check ends; exit code 0 when green. Verified 2026-12-08 (PR #157).

**Waiting for one run**

    gh run watch <run id> --exit-status

When: a run on `master` after a merge, or a workflow without a PR. Output: the jobs and steps until the end.
Verified 2026-12-08 (run 48176383301). Find the run id with:

    gh run list --branch master --limit 3

When: after every merge, to see CI and CodeQL on the merge commit. Verified 2026-12-09.

**A gate of a game, reproduced on GitHub** (K346)

    git switch -c probe/<name>          # from the branch that holds the runner
    (write .github/gate-probe.json: repository, head, base, gate, heap)
    git push origin probe/<name>

When: a game's gate fails and the reason is not clear; never a local run over the game's whole tree. The push
starts `gate probe` (`.github/workflows/gate-probe.yml`): it checks out the game's head and base (read only), installs
as the game's CI does and runs the kit's `tools/gate.mjs`; the run's summary has the exit, the time, the largest memory
of one process and the runner's last output. Delete the branch afterwards. Not yet verified.

**The pictures of the blocks, taken on GitHub** (K359)

    git push origin next/v0.70.0:refs/heads/shots/<name>     # starts `block shots`
    gh run download <run id> -R weudlll-cyber/seasonal-kit -n block-shots -D logs/shots-<name>

When: after a change that can alter a block's look, in place of a local picture run (several minutes, the PC's limits).
The push starts `block shots` (`.github/workflows/block-shots.yml`): `showcase/blockShots.spec.ts` takes every form of the
panel, the ranking and the podium, on a fitted frame and a plain page, and the screens of the head and the bars, at
1280 x 630 and 1279 x 663 at 1.5 and at 412 x 915 at 2.625, light and dark, at a root font of 16 and of 32 px
(`rootFontPx`, K362), and writes one montage of each block at each window (`montage-<block>-<window>.png`, with
`.html`) beside the pictures (`<block>/16px`, `<block>/32px`). One job for each block, then one job that joins them as the
artifact `block-shots`, kept for three days. The author opens every montage and every picture at full size. Delete the
`shots/` branch afterwards.

**Reading only the failing part of a red run**

    gh run view <run id> --log-failed > logs/run-<run id>.log

Then search it (Grep the file for `Error`, `FAIL`, `✘`, or read its tail); never read the whole log. Not
yet verified.

**The full checks of a pull request**: `pnpm verify` (format, lint, typecheck, all tests with coverage at
95 % or more) and the showcase (`pnpm showcase:test`, every component in 5 viewports and 2 themes) run in
CI's `verify` and `showcase` jobs. Not run locally (K150), unless a red run's log cannot explain the failure.

**The dry image test**: `.github/workflows/release-image-dry-test.yml` runs on a pull request that touches
`release-image.yml`, itself or `.github/test-image/`; it builds the test image with `dry_run: true` and
proves nothing was pushed, signed or tagged. It cannot run locally. See its runs with
`gh run list --workflow release-image-dry-test.yml --limit 3`. Not yet verified.

## The sweep

**One part locally** (only to reproduce a red part; the full sweep is GitHub's)

    SK_SWEEP_SHARD=1/3 pnpm sweep

Touches: the showcase on port 4317, as the browser spec above. Time: several minutes a part. Output: a
finding names the screen, size, font, theme and check. Not yet verified.

**A targeted re-check** after a fix: only the checks the fix can change, through the workflow's `checks`
input (a comma list of `probe`, `floors`, `axe`, `contrast`; empty is the full run):

    gh workflow run sweep.yml --ref <branch> -f checks=probe,floors

The sizes and themes of a re-check are options of `sweep()` in the spec (HANDBOOK "A screen meant to fit",
the re-check row). The workflow runs three parts and a `summary` job that merges them; its report is the
`sweep-report` artifact. It also runs nightly on `master`. Not yet verified.

## sk-compare on a game checkout (K140)

Run in the game's own folder, on its adoption branch with the new kit installed (the game's checkout, never
the kit's):

    pnpm exec sk-compare --game <game> --build "pnpm build" --run "<capture command that names the spec file>"

When: a kit adoption, before the owner looks at the pictures (HANDBOOK "Before/after images of a kit
adoption"). Touches: a plain temporary clone of `--base` (default `origin/master`) under
`<temp>/SeasonalCompareClone/<game>`, never a git worktree; the game's stand-in and test database, never its
development database; pictures in `<the game's folder>-compare\<game>\<kit version>\` (the folder is in the
game's `"seasonalKit"`, HANDBOOK "Ports and folders of a game"; without that entry the run stops, since v0.63.1). Time: the game's
build twice plus two capture runs. Output: the folder and the count of changed screens. Name the spec file in
`--run` (or give `--capture <files>`): without either, the run is refused before anything is cloned (since
v0.58.0). `--root <folder>` (or `SK_COMPARE_ROOT`) puts the pictures elsewhere. `--help` prints every option (verified 2026-12-09, `node dist/testing/compareCli.js
--help`). After the merge:

    pnpm exec sk-compare --clean <game>

It deletes the game's comparison folder (and the `-compare` folder when empty) and the clone, and ends non-zero
naming what is left; a new run deletes only the version folders the tool made (they carry `.sk-compare`). Not yet verified.

## Reviewing differing pictures (K379)

A compare run that differs in hundreds of pictures is reviewed by groups, not by picture. This paragraph is copied
into each game's HOW-TO-CHECK.md:

> The pictures of a compare run are reviewed by groups (`review.md`, `sheets/`). Fresh helpers do the review, not the
> author: each takes a share of the groups, opens every sheet (the master's and the branch's piece of each window and
> theme side by side; the phone windows are in every group) and the full-size pictures it names, and returns for each
> group one verdict, "the kit's look", "wanted change" or "fault", and one line why. The author records them with
> `sk-review set`, fixes every fault at its cause, runs the compare again, carries the verdicts of the groups that did
> not change over with `sk-review carry`, and has only the groups that changed looked at again. `sk-review check <folder>`
> must pass before a report says "pictures reviewed"; until then the report says how many groups are open.

When: after every compare run with differing pictures. Touches: `review.json` and `review.md` in the run's folder
only. Output: the groups, their verdicts and the check's line.

## The ops tests

The ops tests are bash for Linux and run in CI's `ops` job (`.github/workflows/ci.yml`, with shellcheck
first). **They do not run on Windows under Git Bash**: on 2026-12-09 `bash ops/test/operator.test.sh` failed
its three terminal checks (no terminal) and `bash ops/test/image.test.sh` its "no cosign" check (a bare
`PATH` cannot load bash's libraries), both from the environment, not the scripts. Read a red `ops` job's
failing step instead (`gh run view <id> --log-failed`). Each prints `ok` or `FAIL` per check and ends with
the count of failures.

    bash ops/test/website-route.test.sh

The route file in the real nginx and Caddy (docker), the forged identity headers included (K154). Linux with
docker only.

    bash ops/test/backup.test.sh

Back up, drill and restore on a real PostgreSQL (docker, `age`). Linux only.

`backup-url`, `backup-units`, `operator`, `image` and `ops-bundle` (`bash ops/test/<name>.test.sh`) use
stand-ins only; `admin` and `host-baseline` need `sudo`. The PC backup pull is Pester 5 under `pwsh`
(`pwsh -NoProfile -File ops/test/run-pester.ps1`, since v0.58.0 K166: a script file, because the command
guard judges the string of `pwsh -Command "…"` as a command line, so its `;` was blocked). The owner's PC has an older
Pester (it refused `-Output` on 2026-12-09), so the script stops there at once; the run that counts is CI's.

## Nightly and before a release

**The last nightly runs** (K186; the first thing of every order)

    gh run list --event schedule --limit 12 --json name,conclusion,createdAt,databaseId

One line per workflow and night; `gh run view <id> --json jobs` names the red job, `gh run view <id> --log-failed`
its log (long: save it to `logs/` and `grep` it for `✘`, `Error` and `##[error]`). A red run is reproduced on
the current `master` with `gh workflow run <file> --ref master` (the sweep and the browsers have
`workflow_dispatch`), because the night may already have been fixed. The workflows that run nightly:
`ci.yml` (05:17), `sweep.yml` (02:41), `browsers.yml` (03:29, Firefox and WebKit), `quality-stock.yml` (03:53),
`static.yml` (04:17), `codeql.yml` (Monday 04:23). Verified 2026-12-16.

**The showcase in Firefox or WebKit** (the nightly's browsers; `SK_BROWSERS=all` adds them to the config)

    env SK_BROWSERS=all pnpm exec playwright test showcase/<spec> --project=firefox --reporter=dot --workers=2

Install them once with `pnpm exec playwright install firefox webkit`. Run one spec file at a time and one
Playwright run at a time (the showcase server holds port 4317). On the owner's Windows PC Firefox gives the
CI's answer for layout specs; a whole-suite run there is slow (about 10 minutes) and WebKit adds failures that
CI's Linux does not have (screenshots, compositor), so a red nightly is reproduced with the spec file, not the
suite. `showcase/testing.spec.ts` as a whole stalls in local Firefox (no output for 8 minutes, the showcase
server on 4317 dying; CI's Linux runs it): run its button tests with `-g "button"`. A hung run leaves the
showcase server on `[::1]:4317`: find it with `netstat -ano -p tcpv6` and stop that PID with
`taskkill //PID <pid> //T //F` (two slashes in Git Bash). A skipped file still runs its `afterAll`: never write one that works on an empty variable (a skipped
`play.spec.ts` once removed the folder above the repository in CI). Verified 2026-12-16.

**The code-quality gates** (knip K151, the other four and the rule "new against the base" K272;
[tools/quality-gates.md](tools/quality-gates.md))

    pnpm gate knip
    pnpm exec knip --reporter compact

When: every pull request (`ci.yml`, job `gate`: only findings new against the base fail), nightly as a stock report
(`.github/workflows/quality-stock.yml`) and before a release. A finding is fixed in a change of its own, or the
tool's config learns why it is none. Time: under a minute for knip. Output of `pnpm gate <gate>`: the count; with
`--base <dir>` the new findings, exit code 1 when there are any. Verified 2026-12-09 for knip (three unused exports in
`src/figureBody.ts` and `src/figureHead.ts`).

A one-off script that drives Playwright by hand (a debugging page) must live inside the repository (`logs/` is git-ignored): from the scratchpad it cannot resolve `@playwright/test`. `bash scripts/ops-bundle.sh vX.Y.Z <folder>` needs the folder to exist already (`mkdir` it first). Verified 2026-12-10.

**The release** follows [RELEASING.md](RELEASING.md) step by step: version, CHANGELOG, `pnpm build` and
`dist/`, the PR, `gh pr merge --merge --delete-branch` with the owner's approval, the annotated tag on the
merge commit (`git tag -a vX.Y.Z <merge commit> -m "vX.Y.Z: <one line>"`, `git push origin vX.Y.Z`), the
ops bundle (`bash scripts/ops-bundle.sh vX.Y.Z <folder>`) attached with `gh release create`, CI and
CodeQL on the merge commit. The delivery proof (DELIVERY.md) runs before the merge, on the branch (K171). Not yet verified as a whole.

**Only `master` is left on origin** after a merge:

    git ls-remote --heads origin

Output: one line per branch; besides `master` only Renovate's open branches (and, during an unattended
night, its sheet branch). Verified 2026-12-09.

**Three commands that bite** (found at the v0.67.0 final check; the rest of that check's notes are in
[archive/HOW-TO-CHECK-notes.md](archive/HOW-TO-CHECK-notes.md)):

- `gh pr checks <n> --watch` returns early while checks are still queued: sleep, then poll `gh pr checks <n>`.
- Never put backticks inside a double-quoted shell string (`node -e "..."`): the shell runs them as command
  substitution. Text with backticks goes in through the Edit or Write tool.
- A multi-step script goes into the scratchpad with the Write tool and runs as `node <path>` alone; the command
  guard blocks chained state-changing commands and heredocs that hide a second command.
