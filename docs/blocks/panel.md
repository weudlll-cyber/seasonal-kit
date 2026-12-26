# Block design: Panel

Status: design only (night chain 2, 2026-12-26). Nothing is built from it. It is step 1 and the plan for steps 2 and 3
of HANDBOOK "Building blocks (K262)" (on `feat/base-blocks`). Scope and removal list:
[KIT-LIST-2026-12-25.md](../KIT-LIST-2026-12-25.md) (PR #219), "Panel". Read from `origin/proto/simple-fit` and
`origin/feat/base-blocks`; neither is changed here.

## 1. What it is

A titled section of a screen: a heading, a body, an optional foot (actions), and a body that scrolls inside the panel
when the slot the fit gives it is too small. It is the card a game's lobby, side column, recap and settings screens are
made of. It is not a dialog (a dialog is a layer; this one is in the page), not a list (Ranking) and not a result
(Podium).

The kit has `.sk-panel`, `.sk-panel--inset` and `.sk-panel--bare` in `css/components.css` today (a surface only, no
structure, no scroll). The block gives that surface its parts.

### What a project hands it (content only)

| Part        | Type / form                            | Notes                                                                             |
| ----------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| `title`     | node                                   | The heading's text. Required, or `label` (below) for a panel with no visible one  |
| `level`     | `2` to `6`                             | Heading level; the kit never picks it, the page's outline does (as `ResultFrame`) |
| `label`     | string                                 | Accessible name when the heading is not shown (`sk-caption` only look)            |
| children    | node                                   | The body. May hold a `LoadState`, a Ranking, any content                          |
| `foot`      | node (optional)                        | Buttons or one line; held at the panel's foot, never scrolled away                |
| `aside`     | node (optional)                        | One small thing at the heading's end (a count, a toggle). One slot, no more       |
| `look`      | `card` (default) \| `inset` \| `plain` | The three looks the kit already has (`sk-panel`, `--inset`, `--bare`/frameless)   |
| `leastRows` | number (optional)                      | Passed to `ScrollBox` when the body is a list; unset for prose                    |
| `tone`      | none \| a season (`spring`..`winter`)  | Frame colour from a season token; the game gives the season, not a colour         |

States: normal; `scrolling` (the body is taller than its slot: the kit's foot shadow shows, nothing else changes);
`empty`/`loading`/`failed` are the body's own (`LoadState`), not panel states.

### Markup it renders

```html
<section
  class="sk-panel sk-panel-block"
  data-sk-block="panel"
  data-sk-look="card"
  aria-labelledby="…"
>
  <header class="sk-panel-head">
    <h3 class="sk-panel-title" id="…">Title</h3>
    <div class="sk-panel-aside">…</div>
  </header>
  <div class="sk-panel-body sk-scroll-box" tabindex="0" role="region" aria-labelledby="…">…</div>
  <footer class="sk-panel-foot">…</footer>
</section>
```

`data-sk-block="panel"` is how the sweep finds it (`probeBlocks`). The body is a `ScrollBox` (reused) with
`useScrollTabStop` (reused) so a body that scrolls is a named tab stop (axe `scrollable-region-focusable`); a body that
does not scroll takes no tab stop (as the kit does for `.sk-docked-main`).

### CSS it owns (`css/blocks.css`, `sk-` prefixed)

`.sk-panel-block` (a column grid: `auto minmax(0, 1fr) auto`, so head and foot keep their size and the body takes the
rest), `.sk-panel-head`, `.sk-panel-title` (the `sk-caption` look: size, spacing and colour from `--sk-caption-*`),
`.sk-panel-aside`, `.sk-panel-body`, `.sk-panel-foot`, and `[data-sk-look]` / `[data-sk-tone]` variants. No new
`@property`, no `!important`, no media query for a window size: the phone form comes from the container (see 2).

### Tokens it uses

Existing only: `--sk-color-surface`, `--sk-color-border`, `--sk-radius-*`, `--sk-space-*`, `--sk-caption-size`,
`-letter-spacing`, `-color`, `-space-above`, `-space-below`, `--sk-list-ground` (so the body's shadow ink follows the
panel's ground), `--sk-hit-target`. A season frame reads `--sk-season-<name>`. Proposed new token: none.

## 2. How it sits on the fit/list system and the base blocks

Reused, nothing measured a second time:

- **`ScrollBox`** (`src/react/ScrollBox.tsx`, `css/scroll-box.css` on `proto/simple-fit`): the body. The panel adds no
  `overflow`, no shadow, no height rule of its own. The foot shadow and the sticky own row (`data-sk-own`) are the
  kit's; a Ranking inside the panel's body keeps them.
- **`leastRows`** (`useLeastRows`): the body forwards `leastRows`. A panel never computes a row floor.
- **The fit** (`markFit`, `data-sk-fit`): the panel takes the room the fit gives it (`minmax(0, 1fr)` in a grid slot, or
  a flex child with `min-height: 0`). The fit counts a list in it with its least rows only; the panel writes no scale,
  reads no size, adds no `ResizeObserver`.
- **`LoadState`, `useLoad`** (K262): the body of a panel that loads. The panel does not wrap them in a second card
  ("put the state where the content stands, not in a card of its own").
- **`ActionButton`, `ConfirmButton`** (K262): the foot's buttons are these; the panel only gives them a row.
- **`dockedLayer`**: not used. A panel is in the page; a layer is for `HelpPanel` and later dialogs.
- **`probeBlocks`**: gets a `panel` entry with its minimum space (below).

Not reused, on purpose: `useOwnPin`, `useWholeItems`, the "More below" sign: removed on `proto/simple-fit`.

Container, not window: where a panel is narrow (a side column) it uses a container query on its own root
(`container-type: inline-size`), so one rule serves a column and a full page. This is the one place the design adds a
mechanism; if the owner prefers none, the panel stays one form and the project's column width does the work (see Q3).

## 3. What replaces each row of the removal list

Every row names what goes, what the block gives instead and what the project still supplies. "Adopt" = step 4.

### Bingo (8 files, 963 lines)

| Row                                 | Replaced by                                               | The project still gives                            |
| ----------------------------------- | --------------------------------------------------------- | -------------------------------------------------- |
| PatternsPanel.tsx (126)             | `Panel` with its rows as children                         | pattern names, the row/column grid, every sentence |
| RecentEvents.tsx (102)              | `Panel` + a list body; the fade-in stays a game animation | event texts, the event fade-in keyframes           |
| AwaySummary.tsx (124)               | `Panel` with `foot` for its button                        | the summary sentences                              |
| Playback.tsx `PrizeList` part (139) | `Panel` around the list; the prize rows are content       | prize names, winners                               |
| matchSide.css panel parts (273)     | the block's CSS; the standings-panel rules go to Ranking  | the column grid of the match side                  |
| frameless.css (50)                  | `look="plain"`                                            | nothing                                            |
| thinScrollbars.css (41)             | the kit's `scrollbars.css` (already in the box)           | nothing                                            |
| scrollRegions.test.tsx (108)        | the kit's test that a scrolling body is a named tab stop  | a test only of its own sentences                   |

Must stay: every sentence and row inside the panels, the season-colour frame of the owner status (`tone`), the column
grid. "Adopt only" parts (OwnerStatusPanel, DrawControls, Interlude, Admin pages) change their wrapper to `Panel`, no
deletion beyond the wrapper.

### Mini Games (22 files, 2,912 lines)

| Row                                                                                                                                                                                                                                                                   | Replaced by                                                                | The project still gives                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| RoomPanel.tsx + roomPanel.css (156)                                                                                                                                                                                                                                   | `Panel look="card"`                                                        | the room's look (tokens), heading text                                                                              |
| frameless.css (47)                                                                                                                                                                                                                                                    | `look="plain"`                                                             | nothing                                                                                                             |
| FocusPanel.tsx (83)                                                                                                                                                                                                                                                   | `Panel` for its body. Its dialog/sheet part is the Dialog block's          | the focus content; see Q5 for the shared split                                                                      |
| NextRound.tsx + nextRound.css (143)                                                                                                                                                                                                                                   | `Panel` with the countdown line as body and the button as `foot`           | the countdown sentence, the action                                                                                  |
| 16 partial files (2,483 lines): WaitingArea, waiting.css, matchWaiting.css, RoundSide, players.css, InfoParts, focus.css, ResultTeams, MatchSummary, summary.css, PrefsPanel, prefs.css, FeedPanels, roundSplit.css 224-228, roundScene.css 113-124, waiting.test.tsx | the panel shell, heading, scroll and foot of each; list rows go to Ranking | headings and body text, players/teams/points, pre-pick rows and save logic, series status and actions, chat content |

Sized when built: these files are partial; only the shell lines go, and each is sized in its adoption commit.

### Cases (3 files whole, 185 lines; about 200 partial)

| Row                                                                                           | Replaced by              | The project still gives  |
| --------------------------------------------------------------------------------------------- | ------------------------ | ------------------------ |
| Lobby.tsx + test (145), ArtifactTable.tsx (40)                                                | `Panel` around the table | row texts and fetches    |
| board.css 139-171, screens.css 207-227, shell.css 156-166/230-244                             | the block's CSS          | the stage layout         |
| moments.css 16-45, FocusBar.tsx (~35, test ~25), Chronicle shell (~15), detailPages.css 38-69 | `Panel` shell            | roster/chronicle content |

Stays: all `sk-panel` account, admin and settings screens (they already use the surface; they may take the block later,
Q2), the start card, the stage layout.

### The website (26 files, 3,644 lines; about 430 CSS lines)

| Row                                                                               | Replaced by                                     | The project still gives                   |
| --------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| `.card` in base.css 63-68, AccountCard, AccountPage, admin.css, prices.css        | `Panel look="card"`                             | titles, texts, account content            |
| LandingPage.css home cards (~100), homeCards.jsx, GamesPage                       | `Panel` with `tone` for the game band           | the season colours of each game, the grid |
| CallCard + calls.css, PollCard + polls.css, GameResults + profile.css, Disclosure | `Panel` shell; Disclosure keeps its toggle (Q4) | poll forms, data loading, call content    |

Chat shells, tiles and modals stay out.

## 4. What it deliberately does not do

- No size, scale or measuring of its own: the fit's slot and `ScrollBox` are the only sources.
- No layout of the screen (columns, grids between panels): that is the page's.
- No text of its own, not even "Close" or "Loading…" (the project's, or `LoadState`'s).
- No collapse/expand (a Disclosure is a different part, Q4); no drag, no resize.
- No layer behaviour (focus trap, Escape): that is the Dialog block's.
- No loading of data and no list logic; no colour that is not a kit token.

## 5. Open questions, each with a proposed answer

1. **Heading level.** Proposed: required `level`, no default, so a page cannot get a wrong outline silently (as `ResultFrame` does).
2. **Do the existing `sk-panel` account/admin screens adopt?** Proposed: yes in a later change, class-compatible: `.sk-panel` keeps working, the block adds structure around it.
3. **Container query or one form?** Proposed: container query on the root, since one panel is used in a column and a full page; the rule is one cause (the panel's own width), not a window size.
4. **Disclosure.** Proposed: not in this block; website's Disclosure stays its own until a Disclosure block has its own removal list.
5. **FocusPanel (shared with Dialog).** Proposed: Panel takes the content body; the sheet/dialog behaviour waits for the Dialog block. FocusPanel is deleted only when both exist.
6. **Does the foot scroll with the body?** Proposed: no, held at the foot (the actions must stay in reach on a phone).
7. **Two `aside` items?** Proposed: no; one slot. A project that needs more puts a row in it.

## 6. What will prove it (not run here)

Per HANDBOOK step 3:

- **Usage note** in HANDBOOK "Building blocks": For, The project gives, Watch for, Minimum space.
- **Minimum space** (a row in "Where a part stops shrinking or growing"): head one line of the caption size, foot 44 px, body the least of its list rows or 3 lines of text; a panel never under that, checked by `shortBlocks` for `data-sk-block="panel"`.
- **Unit tests** (`src/react/Panel.test.tsx`, `tests/blocks-css.test.ts` entries): renders title with the given level; no heading level default; `foot` absent renders no footer; the body is a named tab stop only when it scrolls; `look` and `tone` set the data attributes; `leastRows` reaches the `ScrollBox`; a body with `LoadState` shows one state, no inner card; every `sk-` class and `data-sk-` attribute passes `tests/prefix.test.ts`.
- **Showcase** (`?screen=blocks`, light and dark): a panel with prose; with a long list (scrolls, foot shadow, own row sticky); with a foot; each `look`; each `tone`; narrow column; and 390 px.
- **Pictures** by the author at full size: the three looks, a scrolling body, the narrow form, in both themes.
- **Sweep**: `shortBlocks` finds no panel under its minimum; axe finds the named scroll region.
- **Adoption proof** (step 4): per project, the deleted files of section 3 are gone in the same change and the project's own screen pictures are unchanged.
