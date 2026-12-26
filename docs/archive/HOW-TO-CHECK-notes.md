# Notes found while building releases

What was found while building v0.64.2 to v0.67.1, moved out of [HOW-TO-CHECK.md](../HOW-TO-CHECK.md) on
2026-12-22 and 2026-12-26 (K208): narratives and one-off measurement recipes. The commands of the sheet stay there.

## Found while building v0.64.2 (2026-12-15)

- **`TaskStop` does not stop a game's test servers.** The Vite and API children outlive it and a second run stops
  with "port is already used". Find the PID by port (`netstat -ano -p TCP`) and `Stop-Process -Id <pid> -Force`
  (only those you started).
- **A fit's order proof**: `SK_FIT_PROOF=1 pnpm exec playwright test showcase/fitGuaranteeOrder` resizes the
  fitted screens through five window orders and compares each with a fresh load (a hundredth is allowed: the size
  a screen takes is not quite smooth in the scale).
- **A phone's room under the content**: `showcase/dockPhoneReserve.spec.ts`. A squeezed screen is emulated with
  `.sk-docked { flex: none !important; height: 37px !important }`: without `!important` the sweep page's flex
  parent grows it back and the old code looks fine. 320x568 with a 32 px root font shows the sheet's one floor.
- **One Cases stage step**: a scratch spec that wraps `CSSStyleDeclaration.prototype.setProperty` for `--fit` and
  watches `longtask` and `long-animation-frame`; the fit's own share is 9-23 ms of a step, the rest is React.
- The probe's parts are put into the page by name: a constant outside a `COVER` function does not exist there;
  write it as a function.

## What a game's step costs, and whose it is (verified 2026-12-17)

In a scratch clone of Cases, a config of your own that serves a production build (`vite build && vite preview`;
`preview.proxy` follows the dev server's) and runs `e2e/glide.spec.ts` (`SK_GLIDE_OUT`, `SK_GLIDE_WINDOW=2` for
the phone, `SK_GLIDE_CASES=14`). Times swing with the machine's load, so also count: a trace with
`disabled-by-default-devtools.timeline.stack`, and per step the `UpdateLayoutTree` events over 1,000 elements. A
baseline with `settle` returning early in the installed `dist/fitSettle.js` shows what the step costs without a
refit. A time under `ungrow` or `hidden` is mostly the restyle before them: they read first. The log of each
probe's scale (`console.log` in the installed `probe`) says how many a refit needs.

## Found while building v0.66.9 (2026-12-21)

- **A real touch swipe in a spec.** `test.use({ hasTouch: true, deviceScaleFactor: 2 })`, then a CDP session
  (`page.context().newCDPSession(page)`) and `Input.dispatchTouchEvent`: `touchStart`, twelve `touchMove` 16 ms apart,
  a 150 ms stand still (without it the browser flings on the rows and the end state is not the finger's), `touchEnd`
  (`showcase/stripTouch.spec.ts`). Playwright's own `touchscreen` only taps. The browser takes the first 15 px of a
  swipe for its touch slop: a swipe of 150 px on the rows moves the box 135, so a check against the rows compares the
  two boxes' ends and never the finger's distance.
- **A wheel step over the strip against one over the rows** is a measure, not a guess: reset `scrollTop`, move the
  mouse to the middle, then to 2 px under the view, `page.mouse.wheel(0, n)` for one and three steps, wait 700 ms, read
  `scrollTop`; log `deltaY` and `target.id` of a capturing `wheel` listener to see that the strip's event is the box's.
  Equal at 1.5 and 2 (BACKLOG 183).
- **The nightly's red** was read first, as the order says: `gh run list --repo <repo> --event schedule --limit 8`
  names the workflow's runs (the sheet's `--json` form needs the repository flag outside the folder), `gh run view
<id> --log-failed` saved to a file, and `Grep` for `^\S+ in (webkit|firefox)\s+UNKNOWN STEP\s+\S+\s+  \d+\) ` finds
  each failed test in 500 KB of log.
- **A red nightly that Windows does not show: the runner's image, with a volume and an overlay.** Pull
  `mcr.microsoft.com/playwright:v<playwright version>-noble` once; `git archive -o src.tar HEAD` into a scratch folder with
  `run.sh`, and a named volume for `/work` so the install is made once (`env MSYS_NO_PATHCONV=1 docker run --rm
--cpus=2 --name <own name> -v <volume>:/work -v <folder>:/in -v <folder>/out:/out … bash /in/run.sh`). The script
  installs pnpm (the container is new each time), extracts `src showcase` from the tar again (a file changed in an
  earlier try stays in the volume otherwise), copies `/in/overlay/.` over `/work`, and runs the spec named in `/in/args`
  with the project in `/in/project` and `--workers` from `/in/workers`; a try is one changed file in the overlay and about
  a minute. Only that way the Firefox "a small panel" failure showed (5 of 5; 0 of 3 on Windows).
- **Trace a pass without breaking the page.** `console.log` in `src/wholeRows.ts` and a `page.on('console')` in a copy of
  the spec worked; the same line in `src/wholeRowsPlan.ts` (shipped to the fit's probe as one script) left the page
  without its content. Put the log in `fit` and print `view.rows`, `pinTop`, `pinBottom`, `plan`.
- **A box's rows that take the room hide a cut.** In a box with no sticky part the shown rows stretch to fill the freed
  room (`src/wholeRowsRoom.ts`), so a fixture's blank band never shows: `showcase/WholeRowsScreen.tsx` `&column=round`
  has a sticky 1 px part for that. Check a fixture with the planner of the release before: it must fail there.
- **Chromium in the container is not CI's.** `wholeRowsScroll.spec.ts` "a list that does not scroll gives the wheel to
  the page" and, in WebKit, one px after rest in "a small panel" fail there on the unchanged sources and pass on CI:
  compare with the unchanged sources before reading a failure as the change's.
- **A touch near the strip goes to a control close by.** Cases' SVG case token and Mini Games' cells took the touchstart
  although `elementFromPoint` named the box (the browser's touch adjustment, also with a radius of 1): a swipe handler
  checks the place, not `event.target === box`.

## Found while building v0.66.8 (2026-12-21)

- **Is a list moved by anything but the user?** Frame by frame, not by end state: after the last wheel step, sample
  `scrollTop`, `clientHeight`, `--sk-scroll-cut` and the count of `[style*="visibility"]` in a `requestAnimationFrame`
  loop for 1.5 s, and wrap `scrollTop` / `scrollTo` / `scrollBy` of the box to log every script write. Any change
  after rest, or a write that is not the strip wheel, is the fault (`showcase/wholeRowsScroll.spec.ts` does the first
  part). Bingo's review tool takes the probe as a hook after each screenshot in a scratch clone (a `SK_PROBE_DIR`
  call in `e2e/reviewPictures.ts`, never committed), with `--kit <unpacked folder>`; Chromium must be started with
  `ignoreDefaultArgs: ['--hide-scrollbars']` or a scrollbar drag cannot be made. tsx puts `__name` into a
  `page.evaluate` callback: run `window.__name = (f) => f` as a string first.
- **A dead wheel over a box's border is the display scale, not the page.** Playwright's wheel over a box's bottom
  border scrolls it at scale 1 and 1.25 and does not at 1.5 and 2 (`deviceScaleFactor` in `test.use`); the event still
  reaches the page with the box as target, with `deltaY` divided by the scale (100 asked, 67 at 1.5, 50 at 2). Every
  CSS patch tried first (overflow, scrollbar-width, position, sticky, backdrop, anchoring) changed nothing; a page of
  one box and nothing else showed it in ten minutes. Start there before bisecting a game's CSS.
- **A spec that never scrolled passes.** `#even` of the whole-rows screen does not scroll at 1279 x 663; assert
  `scrollHeight - clientHeight` is above the step before trusting an end-of-list check (`#above` of `&column=1` does).
- Held matches of a game (Bingo's DNSA9S, NXYP5J) live in its development database: a scratch Postgres cannot show
  them. Rebuild their box by geometry in the showcase instead, and say so.
- **A box that flips at the end of a list, and the showcase does not.** The own-row copy coming and going at a list's
  end (Mini Games' ranking at 390 x 844, 65 px) did not show in the showcase at any height, scale or row size tried: it
  needed the game's layout (a flex box with a least height, 83 px while the measure lifted it). Do not guess more:
  build the dist with `console.log('KT …', box.scrollTop, box.scrollHeight, box.clientHeight)` in the passes
  (`ownPin` mark, `leastRows` take, `wholeRows` run), pack it, and let the game's review spec write the page's
  `console` lines that start with `KT` to a file next to the probe (a scratch change, never committed). The trace
  shows the order in one run, and a `clientHeight` that differs between two lines is the cause. Rebuild `dist` after.

## Found while building v0.66.7 (2026-12-19)

- **Mini Games' review tool, `--port`** (`pnpm review:pictures --port <p>`): up to Mini Games' `53d81ea9` and `71a08485`
  on `fix/kit-0665` the flag reached the browser but not the server, which kept its own port. Before those commits run
  it as `env SMG_PREVIEW_PORT=<p> pnpm review:pictures --port <p> …`; on them `--port` alone is enough.
- **Mini Games from a scratch clone, whole recipe.** (1) A Docker PostgreSQL on a free port with the credentials of
  its `ops/.env.dev.example` (`smg` / `change-me-dev-only`), named for the scratch (`sk-scratch-pg-smg`): the review's
  teardown reads that file, so without this it reaches the owner's dev database on 5510. (2) In the clone only:
  `SMG_DEV_POSTGRES_PORT` in `.env.dev.example` to that port and `startDevPostgres();` in
  `apps/server/tools/previewWebsite.ts` emptied. (3) `env DATABASE_URL=postgres://smg:change-me-dev-only@127.0.0.1:<port>/smg`
  before `pnpm`. (4) `git checkout pnpm-workspace.yaml pnpm-lock.yaml` before every `--kit <tarball>` run (the second
  run fails with a duplicate `@seasonal/kit` key otherwise), and a new folder for each build's tarball. (5) `--screens all`
  stops on a review-tool flake ("a bot ended the round before it was seen", Bomb Defusal) with the pictures of the games
  before it kept: name the screens that matter.
- **Finding a fit that depends on the way to it.** Log `used` and `room` per probe in `fitSettle`'s `probe`, by
  patching `dist/` inside the unpacked tarball and repacking it into a new folder (a patch in the installed
  `node_modules` is undone by the next install). Compare three states at one window: a fresh load, a refit (two
  reloads), and a resize away and back (+90 px of height and back). Inside `settle`, a grid sweep of `used` over the
  scale, started by `document.dispatchEvent(new Event('sk-refit'))`, gives `used(s)` per state: where the sweeps agree
  and the scales differ, the search's start is the cause, not the measure. A sweep after a second `sk-refit` at a
  window 2 px lower changes the room and hides flush effects: keep the room. Snapshot the inline styles and `data-sk-*`
  of the parts per state and compare them. The content of the review screens varies between some runs: compare
  only within a run.
- **A flipping measure is found by logging it over time**, not by a single read: the standings' least height flipped
  every 160 to 330 ms (the pinned copy's `data-sk-own-shown` on and off), and the fit read whichever phase it caught.
  `src/fitStart.test.ts` has the write-sequence comparison (a refit writes what a load of the same screen writes),
  `src/leastPin.test.ts` the copy shown and hidden.
- **A part that is cut although the fit says it fits** is found by a DOM dump at the reading: for each fixed part,
  its bottom, and for every ancestor up to the fit's box its `overflow-y`, client bottom and `scrollTop`. The cause
  was an ancestor between the part and the box that scrolls by design and ends lower than the box
  (`src/fitClip.ts`). A spill search by `scrollHeight` of the root saw nothing, because the parts are the panels and
  not their column: look at the ancestors of the marked parts first.
- **Same content on two kits, never random.** The review screens' rosters vary with bot timing and with whether a
  second page joins. Run one game per run (six screens in one run hit Playwright's 30 minute limit), run
  `next-round` alone for the small roster, and accept a pair only where the main root's reading at scale 1 is equal
  in both kits' logs (about 1 px). A modified kit copy gets its own version (`0.66.7-clip1`): pnpm caches a `file:`
  tarball by name and version, and an edit under the same version never reaches the page. The tool edits
  `pnpm-workspace.yaml`, `package.json` and the lockfile in the clone: `git checkout --` them before every run.
  Cases' review tool needs `--screens all` (or names), `--kit <folder> --scratch`; Bomb Defusal's screens cannot be
  seen by the tool ("a bot ended the round before it was seen") on either kit.

## Found while building v0.66.5 (2026-12-18)

- **A one-pixel leak at a fractional display scale is found by a picture taken twice.** Take the box with its rows
  shown, then with the rows `visibility: hidden`, and compare the band at the clip edge (`rowsShowAtEdge` in
  `showcase/ownPin.spec.ts`, 1.5 scale, several fractional scroll positions). A single picture is not enough: text
  fringes and anti-aliasing look like a leak. A fix is tried over a sweep of window heights (Bingo, 600 to 720 at
  1279 wide: the old rule leaked at about a third of them, the new one at none), not at the one height reported.
- **A real game's screen from a scratch clone, with the kit swapped in.** `pnpm --dir <kit> pack --pack-destination
<folder> --silent` (without `--silent` it lists every file), then `tar --force-local -xzf <tgz> -U
--strip-components=1 -C <clone>/node_modules/.pnpm/@seasonal+kit@*/node_modules/@seasonal/kit` (`-U` removes the
  hard link first, or the store's copy is overwritten); delete `node_modules/.vite` and rebuild a game's client.
  Mini Games: own ports in `previewWebsite.ts`, own PostgreSQL in Docker on a free port, `startDevPostgres` emptied,
  `pnpm run preview:website`. Bingo: `previewPort` and `gamePort` in `package.json`, `SBR_PREVIEW_DATABASE_URL`, a
  match started through its API. Cases: `pnpm review:pictures --screens <names> --out <folder> --port <free>`, no
  database. The website's client imports none of the fit, scroll-box or least-rows parts, so it has no picture.
- **WebKit in the browser specs.** Tab skips links (a spec that tabs to the brand focuses it first); Playwright's own
  screenshot injects a style sheet that a `style-src 'self'` page refuses (the CSP spec ignores the report while a
  picture is taken, a page's or a locator's, `showcase/csp.ts`; it showed only on the Linux runner); a constructed style sheet is refused under that policy too, which was the
  kit's own fault until v0.66.5.
- **Firefox's first 5000 wheel step stops 22 px short of a page's end**: a spec loops wheel steps until "More below"
  is gone (`showcase/pageFit.spec.ts`); a person scrolls again.
- **The runner's browsers on this machine**: `docker run --rm --cpus=2 --name <own name> -v <folder>:/in -v
<folder>/out:/out mcr.microsoft.com/playwright:v<playwright version>-noble bash /in/run.sh` with a `git archive`
  of the branch in the folder, `pnpm install --frozen-lockfile --ignore-scripts` and `SK_BROWSERS=all pnpm exec
playwright test <spec> --project=webkit --workers=1 --repeat-each=<n>` inside (about 3 minutes for the install;
  `MSYS_NO_PATHCONV=1` in Git Bash). WebKit there times out with two workers or `--ipc=host`; one worker works. It
  shows what Windows does not (the Linux fonts and the CSP report of a locator's picture).
- **Two nightly flakes are open**: WebKit `cases.spec.ts` "the fold does not depend on the way to 1536 px" (one
  header folded differently once on CI, 10 of 10 pass locally) and Firefox `resultColumn.spec.ts` at 32 px (passes
  alone, axe times out under six workers). Both are in docs/OPEN.md.

## Found while building v0.66.4 (2026-12-18)

- **A fold that stands on a panel's foot is found in a unit test with `rect` heights, then in one browser spec.**
  `src/foldHeadings.test.ts` gives each fixture a `height`; `showcase/foldHeadings.spec.ts` waits for the strip first
  and sets the inner height second (read before the strip appears and the foot is 39 px under). Chromium, one
  file, about a minute.
- **A style-only change in a unit test** is `document.head.append(style)` then `await` a microtask; `src/fitMemory.test.ts`
  has the cases. The fit's own observer is the only thing that answers.
- **Seasonal Target's long-names result from a scratch Mini Games clone**: Docker PostgreSQL on a free port
  (`SMG_DEV_POSTGRES_PORT`), `startDevPostgres` emptied, 30 bots with demo names, the owner's windows with a device
  scale of 1.5; the host menu's `start-round` starts a `demo: true` quicktest. Delete `node_modules/.vite` after the
  installed kit changes, or Vite serves the old pre-bundled one.

## Found while building v0.66.3 (2026-12-18)

- **A game's screen at the owner's windows, from a scratch clone.** Cases: its `e2e/playwright.config.ts` starts four
  servers and each run leaves them listening (3980, 3990, 5480, 5485): a second run says "Port 5480 is already in use".
  Stop the ones the run started, by process id (`netstat -ano -p tcp`, `taskkill /PID <pid> /T /F`), or give the scratch
  config only the two servers the spec needs. Link the kit as a `link:` folder under `apps/web`, so React resolves from
  the game, never over a store hard link. Mini Games: ports and database as the clone's `e2e/testStack.ts` has them,
  the kit through an `overrides` entry for a `pnpm pack` tarball with a new file name each time (the same name is not
  read again). Bingo: `SBR_E2E_DATABASE_URL` points its test server at any PostgreSQL; its commit 3f9f11c is only on
  `fix/owner-answers-2026-12-15`.
- **Margins in a unit test.** A `<p>` has the browser's default bottom margin in jsdom too; a part's margin counts
  since v0.66.3 where the part has a box, so a fixture says `margin: 0` where it means none.

## Found while building v0.66.10 (2026-12-22)

- **Measure the inputs of a rule before the games decide it.** The first reading of the fold decision ("a part moves
  below the fold where the band is smaller than its first row") was written, unit-tested and passed the showcase, and
  was wrong in two real games: Cases' first rows are 90 px high (a band of 20 to 53 px is always smaller) and Mini
  Games' waiting screens have a tall first block (a band of 131 px where there was none). A one-page probe that prints,
  per heading in `.sk-docked-main`, the part's top, the heading's bottom, the first row's height and the foot (the
  inputs of `foldCut`), costs one run in the game and decides the rule.
- **A test of the old rule fails first.** `showcase/foldHeadings.spec.ts` "a whole heading stays": put the new file's
  `src/foldHeadings.ts` aside with `git stash push src/foldHeadings.ts`, run the spec (it must fail), `git stash pop`.
- **jsdom headings have no height.** `src/foldHeadings.test.ts` gives every heading 30 px in `boxOf`; a test that wants
  a whole heading says so.

## Found while building v0.66.11 (2026-12-22)

- **A fit scale that "regressed" may be the same kit run twice.** Mini Games' Seasonal Target player result gave 0.76,
  0.76, 0.76, 0.60 on v0.66.8 and 0.76, 0.76, 0.60, 0.60 on v0.66.10: the standings' tie order (host row first or own
  row first) changes the list's least height (112 px against 153 px). Before a bisect, run the screen four times on the
  one kit; a flip inside one kit is the game's content, not the release (HANDBOOK "Checking a release in the real
  games", the table of fit scales).
- **A panel the fit does not read.** Print `root.contains(box)` and the list of `[data-sk-fit-scale]` elements from the
  installed kit (a `sed -i` on `node_modules/@seasonal/kit/dist/fitMeasure.js` that pushes into `window.__fitlog`; the
  scratch probe reads it) before building a fix in `measure`: Mind Games' round column carries the scale but is outside
  the scene's root, so a reading in `measure` never saw it.
- **`rp.mjs <label> none …` puts the clone's own kit back.** Pass the tarball path to test a build; `none` is the
  pinned one (the first demo run used it and showed no `data-sk-gave-way`).
- **The play tool from a scratch clone** needs `SK_GAME_CONFIG` (JSON with the port of the preview) and `SK_PLAY_OUT`
  (the report folder); the game's fixed port is refused otherwise. A Guess the Number match is 3.5 minutes, Mind Games
  8.4.
- **A play finding that is "only while moving"** is a state that lasted a frame: take the box's snapshot (marks, inline
  `max-height`, rows) at the finding before reading the code; here the strip's border made the box scroll and the box
  scrolling kept the border.
- **Bingo's review tool** is `e2e/reviewPictures.ts` (`--screens`, `--windows a,b,c`, `--kit <tarball>` directly, its own
  Postgres, the game port in `SBR_E2E_GAME_PORT`, `C:\Windows\System32` first in `PATH`); it writes no measures, so a
  scratch patch adds one probe line per picture. Standings flips need a played 7-minute demo match (`/#/quicktest`,
  `choose-demo`) sampled at 390 x 844 at 2: count a height change of 20 to 23 px together with `data-sk-scrolls`
  flipping; zero is the goal. A probe that releases a box's alignment in a column flex parent narrows it and rewraps
  its text: the first `limited` did and kept 38 flips each role, the next one (parent-aware) 0.
- **Cases' review** needs a patch for the `390x844@2` window and a probe line per picture; it runs on an in-memory
  server (ports 6700 to 6709). Compare two kits one after the other on one clone; a state that flips between runs
  (the account delete-question at 390 x 844) needs three runs per kit before it counts.
- **Compare a kit with itself first.** A stretched row hides what lies under it: taking the stretch away (v0.66.11)
  showed a tall card cut through a line in Bingo's lobby that v0.66.10 had pushed out of sight (BACKLOG 195). Read the
  rows under the foot, not only the ones in sight, when a rule stops filling room.
- **The floor state of a Mini Games screen comes and goes with the data** (seasonal-target-result at 1280 x 630: the standings' tie order). To see it, run the one screen four times and keep the runs at 0.60; to see the end of a scroller take the picture after scrolling only that element (`el.scrollTop = el.scrollHeight`, then 400 ms): scrolling every box, the game's inner lists too, moved the screen and read as if the scroller had not scrolled.

## What a refit costs (moved 2026-12-26)

**In a game's scratch clone** (BACKLOG 158): in a game's scratch clone, a spec of one's own that wraps
`CSSStyleDeclaration.prototype.setProperty` to set a `performance.mark` at each `--fit` write and at the
`sk-fit-page` event, and reads a Chrome trace (`browser.startTracing`, `devtools.timeline` and
`blink.user_timing`): `UpdateLayoutTree` (with its element count), `Layout` and `RunTask` between the marks.
The task holds the game's own update too. Say N and the machine's CPU load with every number. Verified
2026-12-14.

**What a refit costs in a whole match** (v0.64.1): the same wrap, in a spec that plays Bingo's demo match with
the host console and a player (1280 x 630 at 1.5), takes a rolling 12-second trace and keeps only the chunks
that held a long task (`PerformanceObserver` for `longtask`, a `requestAnimationFrame` gap loop). A refit is the
`--fit` writes less than 300 ms apart; the long task that holds the first write is split into what comes before
the write (the game's mounting) and what follows (the fit). In the trace the task event is
`ThreadControllerImpl::RunTask`; to see which call forces a layout, add `disabled-by-default-devtools.timeline.stack`.
Take the CPU load as samples during the run and give it with every number: two runs under different load are
compared by their counts of restyles and layouts (a refit of three writes: about 13 restyles and 12 layouts
before v0.64.1, 7 and 6 after), not by their times. One run takes 9 minutes; a Postgres and a mail container on
ports of their own are needed (`sk-scratch-pg-*`, `sk-scratch-mail-*`).

## Notes from the v0.67.0 and v0.67.1 final checks (moved 2026-12-26)

**Notes from the v0.67.0 final check** (2026-12-23; what had to be searched or retried):

- `gh pr checks <n> --watch` returns early while checks are still queued: sleep, then poll `gh pr checks <n>`.
- A scratch game consumes the kit from the packed tarball (`pnpm pack`), not from `dist/`: its CSS is read from the
  tarball, so repack after every source or CSS change and reinstall in the scratch clone.
- Never put backticks inside a double-quoted shell string (`node -e "..."`): the shell runs them as command
  substitution. Text with backticks goes in through the Edit or Write tool.
- A multi-step script goes into the scratchpad with the Write tool and runs as `node <path>` alone; the command
  guard blocks chained state-changing commands and heredocs that hide a second command.
- The fit-memory timing run (K216) is a one-off script over 300 refits, with and without the memory: 627 ms against
  8932 ms. Rerun it only if `src/fitMemory.ts` changes.
- (Before v0.67.1) A dark panel on a light page needed `--sk-scroll-ground` set to its own ground, or the sign's pale band covered its
  last row; look for it in the pictures of every game's dark panels.

**Notes from the v0.67.1 final check** (2026-12-23):

- Mini Games' `review:pictures` rewrites `pnpm-workspace.yaml` with the kit override: put the files back before every
  run (the command under "The final check of a change to a screen"). Bingo's takes `--kit` as an unpacked folder
  (its own `tar` call reads `C:` as a host): unpack the tarball first.
- Two pictures of one game differ in data (codes, times, the order of a live call): compare the two kits with the kit's
  own `compareImages` (`dist/testing/compareImages.js`), view the side-by-side, and read a changed clock as no change.
- The sign has no ground since v0.67.1 (K220): a row under it shows as a faint ghost behind the words. Look for it in
  the pictures of every list with a half row.
- The Mini Games fit of seasonal-target-result no longer flips with the standings' tie order: three runs, 0.60 and 0.74.
