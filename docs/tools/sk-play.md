# sk-play: the played match

The manual of the kit's played-match tool (K172), moved out of the HANDBOOK on 2026-12-22 (K208). The
rule that decides when a match is played is in [HANDBOOK.md](../HANDBOOK.md) "A played match": only where a
change can have altered what the match shows. This file says how the tool works.

## The played match: sk-play (since v0.61.0, K172)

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
   a busy machine one of a few seconds. A part in motion is not judged at all (since v0.68.0, K287): the kit has one
   notion of "moving" for the probe, the sweep and the played match, a part that, or whose ancestor, runs an
   animation or transition that ends, carries `data-sk-motion`, or whose box is not where the pass noted it a
   moment before, whatever drives it (a script, a timer). No cut or cover is reported on it; a part that stays over
   another at rest is.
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
    uses: weudlll-cyber/seasonal-kit/.github/workflows/play.yml@v0.68.0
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

**When the nightly call fails** (since v0.69.0, K317; before, it only warned). What the match shows never fails it: a
finding, even a NEW one that makes the play command exit non-zero after its report is written, is a warning
(`The match found something new`). A run without a result fails, in its own step, and the page names which:

| Failed step                                            | Means                                                                                                                                                 |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `The start command`                                    | the caller's `start` exited non-zero; the match is not played without what it starts                                                                  |
| `The match gave a result`, `The play command failed`   | the play command exited non-zero and wrote no `compare.md`, the last file of a match: it did not run to its end (an `EADDRINUSE` after 23 ms is this) |
| `The match gave a result`, `The match wrote no report` | there is no `summary.md`, whatever the play command's code                                                                                            |

The summary and the pictures are kept all the same (`!cancelled()`), and the run page's summary says where to look.
The workflow uses no action of the kit's own (the caller's checkout has the `setup` it copied and nothing else), so its
browser cache is written out in its steps as the sweep template has it.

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
the game's own folder ([HANDBOOK.md](../HANDBOOK.md) "Ports and folders of a game"); a new run deletes
the previous one's pictures, and only a folder sk-play made or an empty one is touched.
A game's own lines for `summary.md`, such as the night's random seed, go in the option `summaryLines` (since
v0.65.1), not appended afterwards: a run with a new finding throws, and they are in the file all the same.

```ts
await playMatch(browser, script, { summaryLines: () => [`Random seed: ${seed}`] });
```

**Recordings of the screens** (since v0.69.0, K319). With the option `screens` (`{ screens: { <name>: reader }, names }`)
the run also writes `recordings/<screen>@<window>-<hash>.json` into its folder, at the lobby and at every change of
phase: what each registered screen needs to be drawn again by the screen bench (props and store state, real names
replaced by "Player N", a secret refused by path and the run then throws). Equal content is one file; without
`screens` nothing is written. How a game registers its screens: [HANDBOOK.md](../HANDBOOK.md) "The screen bench".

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

**Three variables of a run** (since v0.69.0, K316), all read by `playMatch` and none needed by a game that is content with the
rule above:

| Variable                   | Says                                                                                                                                                                                                                                                                                     | Default                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `SK_PLAY_AGAINST=<branch>` | the last run of that branch in `history/` is the one to compare with (a branch's run is filed under its name; this run is still kept under its own branch), so a fix branch is set against `master` at once; the table says `branch master`                                              | the run's own branch                          |
| `SK_PLAY_BY=family`        | findings are matched by family: the screen they name, the kind and the place, without role, window and phase, so one fault seen by three viewers is one finding and a run that played another seed (other names, other numbers, other phases) compares fairly; `place` is the rule above | `place`                                       |
| `SK_PLAY_PORT=<port>`      | the game server's port for this run, read by `gameConfig` for the game's Playwright configuration and for `playMatch` alike, so they cannot differ; for a runner or a machine where the fixed port of `package.json` is taken (`EADDRINUSE`)                                             | the `port` of `seasonalKit` in `package.json` |

A word `SK_PLAY_BY` does not know, or a port that is no whole number from 1 to 65535, stops the run; nothing is guessed. The
nightly workflow names its pictures by the call and the attempt, `play-pictures-<id>-<n>`, so two calls in one run never meet on one name.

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
