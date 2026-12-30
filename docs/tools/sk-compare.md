# sk-compare: before/after images

The manual of the kit's before/after picture tool (K140), moved out of the HANDBOOK on 2026-12-22 (K208). A
kit adoption no longer needs these images (the kit's own review pictures replace them); the tool stays for
"Before production" in [HANDBOOK.md](../HANDBOOK.md). The pictures it takes and the verdict it writes are
`capture` and `compare` ([capture-compare.md](capture-compare.md)); this page is the adoption flow around them.

## Before/after images of a kit adoption (K140)

Owner decision of 2026-12-03, for every game. The sweep checks that things fit; this shows what changed.

**What it makes.** For each screen the game's sweep declares, at 1920x950, 390x844 and, since v0.60.2, the owner's two windows 1280x630 and 1279x663 at a device pixel ratio of 1.5, at a 16 px root font, in light: one picture on the game's current `master` (the old kit) and one on the adoption branch (the new kit). Each pair is compared pixel by pixel; the owner gets only the screens that changed visibly, one image each (under `changed/new/`), old on the left and new on the right, the changed area outlined, and a short `verdict.md` (the verdict of [capture-compare.md](capture-compare.md): `compare`) that lists changed, unchanged and not comparable screens. A pixel differs where a colour channel is more than 48 (of 255) away, and a screen is changed from 16 differing pixels: the faint fringe anti-aliasing leaves on a glyph's edge is below both (`PIXEL_DELTA`, `MIN_PIXELS` in `src/testing/compareImages.ts`; the tool's numbers, nothing the owner sets). A screen that changes by itself (a clock, a timer, a random value the stand-in does not pin) is "not comparable", with that reason, never "changed": each screen is taken twice a moment apart and the two must agree.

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
- **Several games in one repository.** Call `captureScreens` once for each game into the **same** folder (`SK_COMPARE_OUT`) with **unique screen names** (prefix them with the game): each call adds to `take.json`; a name given twice, in one call or across calls, is an error naming it. One call with all the screens works as well.

**The first adoption, nothing of the compare set-up in the base (no capture test, no `compare` script, no `node_modules`).** `sk-compare` does these by itself (v0.53.0); nothing needs a scratch script:

- **The base is installed.** The clone has no `node_modules`: before `--build`, `sk-compare` installs it with the clone's own package manager from its lockfile, frozen, **without install scripts** (`pnpm install --frozen-lockfile --ignore-scripts`, `npm ci --ignore-scripts`, `yarn install --frozen-lockfile --ignore-scripts`; no lockfile, no install). A build that needs an install script says so with `--install "<command>"`, which replaces the automatic one (`--install ""` installs nothing). `--build` is then only the build (`pnpm build`), not `pnpm install && pnpm build`.
- **The run command may not exist on the base.** `--run "pnpm compare"` where the base has no `compare` script (and the working tree has): the base runs the working tree's script body, with the arguments after its name, with the clone's `node_modules/.bin` on the `PATH`, and says so. A script the base has, and any other command, run as they are.
- **The capture test and config are copied.** `--capture <files>` (comma separated) copies those files from the working tree into the temporary base clone, at the same paths. Default: the spec file the (resolved) run command names **and the Playwright config it uses** (`--config`/`-c`, else the nearest `playwright.config.*` from the spec up to the repository's root). Anything else the spec imports (a helper, a fixture folder) is named with `--capture`, e.g. `--capture e2e/capture.spec.ts,e2e/helpers`.
- **The base takes `captureScreens` from the adoption's kit.** After the base's own build, the new kit's `dist` is copied beside the old as `dist-compare`, and the old `@seasonal/kit/testing` entry re-exports it; the base's pages, CSS and server stay the old kit's, which is what is compared. The kit in the base is never written through a link: a kit outside the clone is refused.

**The limit:** the base must still build and serve the same screens as the capture test opens; a screen the base cannot open is "not comparable", with the reason. A run command that names no spec file (itself or in its package script's body) and comes without `--capture` is **refused before anything is cloned**, naming both ways out (since v0.58.0, Seasonal Cases SC-N42: a filter by name such as `--project=screens compare` copied nothing into the base, whose run then walked the whole project for 45 minutes and ended "old has no take.json"). A game whose base has a capture of its own passes `--capture`.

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
  resume the clock before a resize, as Seasonal Cases does, or (since v0.68.0, K288) tell the wait that the clock is
  held: `settle(page, meant, { heldClock: true })` (and `setTheme`'s last argument) advances the held clock one
  frame (16 ms) at a time while the fit is on its way, within the usual 5 s, and leaves it held otherwise; without
  the option the wait behaves as before and its error names the held clock; and **an axe run under `pauseAt` may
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
- **"More below" is the kit's** _(v0.47.0 to v0.67.6; on `proto/simple-fit`, not released, there is no sign, no
  strip and no words: a box that goes on shows a soft shadow at its foot, K252, K255, K261, and the probe's sign
  checks are gone)_ (v0.47.0, K135): a box of a game that scrolls and should say so is a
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
- **As many items as fit whole, and the rest counted** _(v0.65.0 to v0.67.6; `useWholeItems` is not on
  `proto/simple-fit`, K255)_ (since v0.65.0, `src/wholeItems.ts`): for a box of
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
- **The fold stands below a part's whole foot** _(v0.66.4 to v0.67.6; `foldHeadings` is not on
  `proto/simple-fit`, K255)_ (since v0.66.4, `src/foldHeadings.ts`): the strip "More below" marks
  where a docked screen's box ends. A panel that ends at the fold and draws its own foot (a border, a background,
  a shadow) shows that foot whole: the kit takes up to three quarters of the page's and the panel's own top
  padding to lift it (outermost first), and puts it back when the strip goes. A foot with more under it than the
  paddings hold is left, not cut.
- **The page around a docked screen is the kit's** (since v0.65.0, `css/dock.css`): a game marks the box that
  holds its header and its docked screen `sk-docked-page` (its `#root`, or its shell) and writes no height of
  its own: the box is the visible height, the header keeps its own, the docked screen takes the rest however
  deep it lies, and the screen's content keeps its height while its area scrolls. The docked screen's least
  height stays the kit's (no `min-height` on `.sk-docked`). A game's own rules win over these.
- **The viewer's own row is held at the box's edge** (prototype "simple fit"; replaces the pinned copy of v0.65.0 to
  v0.67.6): the row takes `data-sk-own` and is the one row; the kit holds it `position: sticky` at both edges of its scroll box
  (`css/scroll-box.css`) on an opaque ground (`--sk-list-ground`, set by a game whose list stands on no flat colour), its
  corners and its gap to the edge painted on that ground, a soft band over the rows above it. A game builds no copy of the
  row and writes no rule for it; its highlight is a `background-image` (it lies over the ground). A table row is held too.
- **The fold never cuts a heading** _(v0.65.0 to v0.67.6; `foldHeadings` is not on `proto/simple-fit`, K255: half
  rows at a list's edge are normal there)_ (since v0.65.0, `src/foldHeadings.ts`; the rule of v0.67.0, owner decision of
  2026-12-22): on the docked screen, where the screen's foot would cut a part's heading, the part goes below the
  fold with its first row (`li`, `tbody tr`, `[role=row]`, `[data-sk-row]`, else the element after the heading) and
  a narrow empty band stays above "More below": smaller than the row it hides and no more than half of the screen,
  else the box is left as it stands. A heading the foot shows whole stays where it is, its first row partly under the sign.
  A part whose bottom border or padding alone the fold would cut is moved up out of it, by at most half of the top
  paddings around it (since v0.65.1).
- **A frame in the open phone chat sheet** keeps one message line and a field, 4.25rem (since v0.65.1): the
  kit cannot see into the website's chat. A part more than half the screen high is scrolled through. A game
  marks nothing; a part is what a heading opens.
- **A list box shows its least rows whole, and below them whatever fits** _(v0.67.0 to v0.67.6; on
  `proto/simple-fit` the least rows are the same question (`shownEnd`, `src/leastRows.ts`, K262), with no strip
  and no scroll anchoring helper)_ (v0.67.0, owner decision of 2026-12-22;
  the whole-rows cut of v0.62.0 to v0.66.11, `wholeRows` and `useWholeRows`, is gone): a game sets `leastRows` (above)
  and nothing else. Past the least rows a row may stand half under "More below", also when a screen is newly
  shown; no row is moved, shrunk, stretched or hidden to make the view end on a whole one, and a user's scroll is
  never undone (v0.66.8, K204). A row is an `li`, a `tr`, a `[role=row]` or a `[data-sk-row]`; a game marks a card
  that is none of the first three `data-sk-row`, and a group or divider row `data-sk-row="head"`, so it is never the
  last of the least rows. Headings and a table head's row count so by themselves; `position: sticky` heads and rows
  are pins and are not rows. A box with sticky rows is taken out of the browser's scroll anchoring
  (`overflow-anchor: none`), so a head that grows with the scroll position (a pinned own row) cannot set it jumping;
  new rows above the reader's place move the list there (accepted 2026-12-13, K174; BACKLOG 168).
- **A scrollbar shows only when it is needed** (v0.53.0, K141): in `.sk-scroll-box`, the result's reveal
  box (`.sk-result-reveal`) and its placings box (`.sk-result-places`; these two are CSS boxes of
  `ResultFrame`, not ScrollBoxes) the scrollbar is thin and transparent until the pointer is over the
  box, it has keyboard focus inside or it is being scrolled (`data-sk-scrolling`, set for 700 ms
  after each scroll by the scroll listener of `useScrollTabStop`, `markScrolling` in `src/react/scrollingMark.ts`); on a touch
  device nothing changes. It comes with `@seasonal/kit/scroll-box.css` and `frames.css`, no new
  import. A game's own scrolling box that wants it gives the same two properties on its own
  selector (`scrollbar-color` in both states) and takes `useScrollTabStop` for the mark.
  The thin scrollbar is what shows that a box goes on, with the soft shadow at its foot on `proto/simple-fit`
  (K252); in v0.67.6 and before "More below" was that sign.
- **An owner's floor of visible items is declared to the sweep** (`floors` on the screen: the
  selector, the least number, the sizes and the decision's number; `first: true` where the
  decision means the list's first items). A walk without it does not see a list that shrank. A part
  that takes no pointer (`pointer-events: none`) counts as covering since v0.41.0.
