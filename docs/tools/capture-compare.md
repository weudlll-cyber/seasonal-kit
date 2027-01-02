# capture and compare: pictures that can be compared

The manual of the kit's two picture tools (owner order of 2026-12-27, K270, "kit step 2, the test tools"). They
replace the throw-away scripts that took a master set and a branch set by hand, and the picture part of
`sk-compare` (the inventory is [concepts/test-tools.md](../concepts/test-tools.md)). `capture` takes the pictures;
`compare` sets two or more takes against each other. The kit's own showcase uses them first
(`showcase/takes.spec.ts`).

## capture

```ts
import { capture, RASTER_ARGS, screensFor } from '@seasonal/kit/testing';

await capture(page, SCREENS, {
  out: process.env.SK_TAKE_OUT ?? '',
  sizes: SIZES,
  only: choice.screens,
});
```

A screen is a sweep screen (`SweepScreen`: `name`, `open`, `setup`, `setupPerSize`, a shared setup) and may carry
`openEmbedded`, the way to open it framed by the website. A take is one folder: `take.json` and one PNG for each
screen, size, scheme and mode: `<screen>__<size>__<scheme>[__embedded].png`. A size is `1280x630`, and `1280x630@1.5`
where its pixel ratio is not 1, so one window at six ratios is six names and six files (K308).

- **Sizes and schemes.** Default `TAKE_SIZES` (1920x950, 390x844 and the owner's two windows at a ratio of 1.5)
  and both schemes, light and dark; a project gives its own sizes (the showcase takes its five viewports).
- **Alone and embedded.** A screen with `openEmbedded` is also taken that way, in a picture of its own.
- **The same every time.** The clock stands at 2026-01-15 12:00 UTC (`advanceClockMs` on a screen moves it once, after
  the screen opened); `Math.random` is seeded (`seed`, default `TAKE_SEED`) and starts again at each screen; the
  colour scheme is given to the browser (`emulateMedia`) and set on the page as a person does; the root font is
  16 px and the page hears it; an element marked `data-sk-volatile` is painted over; the page's requests have
  ended and what moves has come to rest before a picture; each picture is taken when the page is still (the text, the boxes and the paint of every element outside
  `data-sk-volatile` read the same for three frames in a row, at most `stillMs`, default 1100 ms, for a page that never
  rests) and twice, and a screen that does not come to rest or looks otherwise the second time is recorded as not
  comparable, with that reason, never as changed. A part that changes less often than every three frames (a clock of
  whole seconds) is not seen as moving: mark it `data-sk-volatile`.
- **Outside data.** `fixtures(page)` runs before each screen opens: it answers what comes from outside the page
  (prices, a member list), usually with `page.route`, the same every time. A screen that is not given a fixture
  for data it needs is "not comparable" where the data comes late or differs.
- **The raster.** A launch flag cannot be set from a page: the project that takes pictures launches Chromium with
  `RASTER_ARGS` (`--force-color-profile=srgb`, no subpixel text, no hinting, no GPU raster), as the kit's
  `capture` project does (`playwright.config.ts`), so the same state is the same picture on any machine.
- **The kit's parts that run on time mark themselves** (K313): no game has to remember `data-sk-volatile` for them.
  They are **StartCard**, whose countdown line (`.sk-start-count`, "Opens in N s") is the mark's own, and
  **PhaseStrip**, whose fill of the part the round is in (`.sk-phase-fill`) grows with the time. The phase's "until
  1:00" is a fixed time, and the other parts read no clock. `src/react/volatileMarks.test.tsx` renders each and reads the
  mark; `tests/volatile-components.test.ts` fails for a component that reads a clock (a countdown, `Date.now`, a
  timer, a clock text) and is not marked and named in this list. A game's own clock, countdown or live counter is
  marked by the game in the same way.
- **A screen opens by address.** A screen that fills the open page with `setContent` starts no new page: the timers of
  the last screen still run and draw numbers from the seed. A screen of a game opens by address (`goto`), which is
  a new page.
- **Only some screens.** `only: ['result']` takes just those screens (a name the list lacks is an error). The names
  come from the map below.
- **A layout built again.** Before a picture the page's layout is built again from nothing (the body is hidden and
  shown), with the scroll of the window and of every box and the focused element kept. Measured: about 1 fresh load
  in 80 painted a line of header text half a pixel off with no change in layout; with the layout built again 160 of
  160 loads were the same.
- **A screen that scrolls on its own.** A component that moves focus on mount (the help panel) scrolls the page
  to a place that depends on how far the layout had come. `scrollTo: '<selector>'` on a screen scrolls that element to
  the top of the window before the picture, so the offset is the same every time.
- **Under `sk-compare`** the first picture also asks the server who it is (game and commit), as before (K178).

### The map: which screens show a changed file

The map sits beside the screens list (`showcase/captureScreens.ts`: `SCREEN_MAP`). It is a list of
`{ files, screens }`: `files` are globs (`*` one path part, `**` any depth), `screens` the names of the screens that
show those files; an entry with no screens says the files show nothing (docs, tests).

```ts
const choice = screensFor(SCREEN_MAP, changedFiles, SCREEN_NAMES); // { screens, unmapped }
```

`changedFiles` is `git diff --name-only <base>`. A changed file that no entry names is `unmapped`, and the answer
is then every screen, because a file nobody mapped may be shown anywhere; the caller prints the unmapped files so
the map is completed. An entry is added only after a change to the file was taken and showed on those screens
alone. A screen name the map does not know is an error. The showcase map has one such entry so far: an outline rule
added to `css/plain.css` changed 8 of 90 pictures, all of the `plain` screen (4 sizes, 2 schemes), and none else.

## compare

`compare` sets the first take (the base, master) against each of the others (one or several branches) in one run.

```sh
sk-compare takes master=<folder> branch=<folder> [other=<folder> ...] --out <folder> [--night <folder>]
```

or `compareTakes([{ label, dir }, ...], out, before?)` in code. A picture is told apart by its screen, size,
scheme and mode, and is **unchanged**, **changed** or **not comparable** (a take gave a reason, or it is in one take
only: never counted as changed).

- **It opens nothing it does not need.** The two files of a picture are read once; equal bytes are unchanged
  without a decode; only a picture whose bytes differ is decoded, and only a changed one writes an image
  (`<out>/changed/<take>/<file>`: the base on the left, the take on the right, the changed area outlined). The
  pixel rule is the old one: a channel more than 48 of 255 away, and 16 pixels or more (`compareImages`).
- **The verdict file.** `<out>/verdict.md` and `verdict.json`: the counts, every changed picture with its screen,
  size, scheme, mode, pixel count and area, and every picture that could not be compared with its reason. The command ends
  0 where nothing changed, 1 where a picture did, 2 on a wrong call.
- **A night against the night before.** `--night <folder of the earlier verdict>` adds a section that sets the
  changed pictures of this night against that verdict: **NEW** (changed now, not before), **GONE** (changed
  before, not now) and **STAYED** (both), the words of the played match's findings (`sk-play`). A night that was
  left out has no verdict to read and is refused.

### The review of the differing pictures (since v0.70.2, K379)

`compare takes` also groups what differs and writes `review.json`, `review.md` and `sheets/<id>.png` under `--out`;
`verdict.json` carries `review.groups` and every changed result its `group`. The method is in
[HANDBOOK.md](../HANDBOOK.md) "Looking at the differing pictures"; the numbers are the tool's:

- **The part.** `capture` writes `parts` into each entry of `take.json`: every element with `data-testid`,
  `data-sk-part` or `data-sk-block`, its name (`<testid>`, `part:<v>`, `block:<v>`) and its box in picture pixels
  (at most 300, the largest). The part of a change is the smallest part that holds the changed region, else the
  part it overlaps most, else `band:top|middle|bottom` (the region's centre in thirds of the picture), and `whole`
  where the region covers 60 % of the picture. A take made before v0.70.2 has no parts: its groups are by band.
- **The kind** (`src/testing/reviewDifference.ts`): `size` (the pictures differ in size), `tone` (no channel
  differs by 110 or more), `shift` (90 % of up to 1500 edge points of the region are found again, moved by up to
  64 px along one axis), else `shape`.
- **The group** is branch, screen, part and kind; its id is those words, so a later run names the same change the same way.
- **The sheet** is the master's and the branch's piece of each member, cut to the region with 24 px of room, reduced
  by a whole factor where larger than 900 x 700, 24 cells to a page (`<id>-2.png`, ...).
- **The commands** (`sk-review`): `check <folder>` (exit 1 while a group has no verdict or line why, is a fault, or
  the group count is not the run's), `set <folder> <id> <verdict> "<why>"`, `carry <earlier> <folder>` (a verdict
  goes over to a group with the same id and the same `signature`, that is the same pictures).

## How a project uses them

1. Put the project's screens in one list (`SweepScreen`s, with `openEmbedded` where there is a framed form) and
   its sizes; give outside data a fixture. Keep the map in the same file. Add a Playwright project that launches
   with `RASTER_ARGS` and runs one spec that calls `capture` into the folder `SK_TAKE_OUT` names, as
   `showcase/takes.spec.ts` does.
2. On a branch: take the branch (`SK_TAKE_CHANGED` = the file `git diff --name-only master` wrote, so only the
   screens the map names are taken), take master the same way into another folder, and
   `sk-compare takes master=<m> branch=<b> --out <v>`. Open the changed images at full size, by the author.
3. At night, keep the last verdict's folder and name it with `--night`.

The pictures are never committed and never a CI artifact; the folders live outside the repository (or in the
git-ignored `showcase/screens/`).

## The old entry

`captureScreens(page, screens, { out })` is `capture` in light at the four old sizes, with `take.json` instead of
`captures.json`. It stays as a thin re-export until Seasonal Mini Games, Seasonal Bingo Royale, Seasonal Cases and
Seasonal Party each call `capture` in their compare capture test; `sk-compare --game <game> --run ...` still makes
the before/after images of an adoption, now through `compare` (`verdict.md` replaces `index.md`, and the changed
images are under `changed/new/`).
