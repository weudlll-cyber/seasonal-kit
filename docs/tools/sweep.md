# The sweep in parts

The manual of the layout sweep's parts (K145), moved out of the HANDBOOK on 2026-12-22 (K208). What the sweep
checks is in the sweep's own source (`src/testing/`) and `docs/templates/sweep.yml`.

## The sweep in parts (since v0.54.0, K145)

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
