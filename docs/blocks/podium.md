# Block design: Podium

Status: design only (night chain 2, 2026-12-26). Nothing is built from it. It is step 1 and the plan for steps 2 and 3
of HANDBOOK "Building blocks" (K262, `feat/base-blocks`). Scope and removal list:
[KIT-LIST-2026-12-25.md](../KIT-LIST-2026-12-25.md) (PR #219), "Podium". The fit and list system is that of
`origin/proto/simple-fit`; nothing is changed there.

## 1. What it is

The winner and placement part of a result screen: the top three as a podium (first in the middle on the highest step),
the winners as a row of figures with "+N more", the prizes and who won them, and one composition that puts the result's
parts (headline, podium, standings, next action) in place by slots. It is the part of a result that says who won; the
list of all placings is Ranking, the card around any part is Panel.

The kit already has `ResultFrame` (`src/react/ResultFrame.tsx`, `css/frames*.css`): headline, lines, proof, reveal,
placings, middle, more, `layout="list" | "board"`, dense and frameless looks. Podium is built **on** it, not beside it:
the frame is the composition, Podium is the winner part that goes in its slots (Q1).

### What a project hands it (content only)

| Part      | Type / form                                                          | Notes                                                                                                 |
| --------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `placed`  | array of up to 3 `{ key, place, name, figure?, note? }`              | Ordered by the server; equal places share a number; never padded                                      |
| `own`     | key of the viewer, or none                                           | Crown/mark on the viewer's step; same `data-sk-own` as Ranking                                        |
| `form`    | `steps` (default) \| `rows`                                          | The phone form is rows (names stay whole); the block picks by container, the project may force `rows` |
| `winners` | optional `{ items, shown }`: names + figures for a many-winner round | The "cheering row": figures, name under each, "+N more"                                               |
| `prizes`  | optional array of `{ key, label, holder?, state }`                   | Cases' plaques, Bingo's prize rows; `state` is the project's text                                     |
| `figure`  | `(item) => ReactNode`                                                | The project's art (a figure, an emblem); the block never draws one                                    |
| words     | `moreLabel`, headline etc. are the project's                         | The block has no sentence of its own                                                                  |

### Markup it renders

```html
<div class="sk-podium" data-sk-block="podium" data-sk-form="steps" role="list" aria-label="…">
  <div class="sk-podium-step" role="listitem" data-sk-place="1" data-sk-own>
    <div class="sk-podium-figure">…figure…</div>
    <div class="sk-podium-name">Name</div>
    <div class="sk-podium-base"><span class="sk-podium-place">1</span></div>
  </div>
  …
</div>
```

Visual order is 2, 1, 3; DOM order is 1, 2, 3 (so a screen reader and the rows form read in place order), done by
`order` in the steps form only, never by reordering the data. `WinnersPanel`'s form is `.sk-winners` (a `ScrollBox`-free
row with "+N more" as an `ActionButton`-style `sk-btn`), and `Prizes` is a `sk-plain-list` of prize rows.

### CSS it owns (`css/blocks.css` or `css/podium.css`, `sk-` prefixed)

`.sk-podium` (a three-column grid, `align-items: end`), `.sk-podium-step` with its height from `--sk-podium-h-1`,
`-2`, `-3`, `.sk-podium-name` (one line, never broken, ellipsis with the full name as `title`), the `rows` form (a column;
step heights drop), `.sk-winners`, `.sk-prizes`. The figure's one-time laugh is a keyframe `sk-podium-cheer`, played once
and off under `prefers-reduced-motion` (the kit's existing pattern).

### Tokens

Existing: `--sk-space-*`, `--sk-color-surface`, `--sk-hit-target`, the `--sk-medal-*` tokens proposed in Ranking, season
tokens for the disc. Proposed new: `--sk-podium-h-1`, `-2`, `-3` (step heights as a multiple of `--fit`, so the
screen's scale moves them; no window-size value). Nothing else.

## 2. How it sits on the fit/list system and the base blocks

- **`ResultFrame` slots** (reused): the podium goes in `placings` or `middle`; the winners row in `lines` or `middle`;
  Ranking's list is `placings`/`more`. The frame's fit marks (`fitted`, `signature`), `usePlacingsFloor`, `layout`,
  `dense` and `frameless` stay the frame's. The block adds no second floor: where the frame needs three rows' height it
  already measures them.
- **Fit**: the podium's step heights are `calc(var(--fit) * …)`, so the fit's scale (K250 to K255, `settle`) sizes it with
  the rest; the block writes no scale and reads no size. In the rows form it is a list and counts toward the fit with
  its least rows (3 rows, or fewer if fewer are placed), as any list (`leastRows`).
- **`ScrollBox`**: the winners overlay for "+N more" (Mind Games' list of 36) is a Ranking in a `Panel`, shown through
  `dockedLayer()` (K262) like `HelpPanel` is: portalled into the docked layer, not measured. Escape closes and the focus
  returns to the "+N more" button (the `HelpPanel` contract). So no new layer mechanism.
- **`LoadState`**: "Nobody wins this round" is the project's `empty` sentence through `LoadState kind="empty"`, not a
  podium state.
- **`ActionButton`**: the "+N more" button and the end buttons (`ResultSide`) are `sk-btn`/`ActionButton`.
- **`probeBlocks`**: `data-sk-block="podium"`, minimum space below.

Not used: the pinned copy, "More below", `useWholeItems` (removed on `proto/simple-fit`).

## 3. What replaces each row of the removal list

### Bingo (9 files, 1,242 lines)

| Row                                                                                                               | Replaced by                                                                                                                                                                        | The project still gives                         |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| components/FinalPlacement.tsx (264)                                                                               | `ResultFrame` + `Ranking` (places, medals, ties, "out" below a divider) + `Podium`. Its `WidePlacement` copy of the frame markup (:104-142) is deleted; the frame is used as it is | the places, "out" words                         |
| components/Podium.tsx (57), podium.css (134)                                                                      | `Podium form="steps"`, phone `rows`                                                                                                                                                | names, places                                   |
| game/InterludeCards.tsx (190, the top-three and climber part)                                                     | `Podium` (or `Ranking` dense) in the recap; the climber row is a `Ranking` row                                                                                                     | the cut-names, season-complete and facts cards  |
| game/ResultSide.tsx (37)                                                                                          | `ResultFrame`'s side/foot slot with `ActionButton`s                                                                                                                                | the rules line, the end buttons                 |
| game/wideFloors.css (57)                                                                                          | the frame's floors and `leastRows` (the "floor of 7 places" is `leastRows`)                                                                                                        | the prize rows that scroll past 3 (a `Ranking`) |
| game/finishedPhone.test.tsx (119), resultSide.test.tsx (102), interlude.test.tsx (podium and climber part of 282) | the kit's block and frame tests                                                                                                                                                    | the game's own words and timing                 |

Counted with Ranking: results.css medal, prize rows, button row; `.sk-result .rank-row` rules; results.test.tsx podium part.

Must stay: the rules sentences, prize names and winners (`PrizeList`), `EndActions.tsx`, `ResultCard.tsx` (a card, not a
placing), `FinalNotice.tsx`, the recap's timing, motion and who sees it.

### Mini Games (9 files whole, 770 lines; 14 files part, 1,501 lines)

| Row                                                                                                                                                                                                                                                                                                     | Replaced by                                                                                                                                                                        | The project still gives                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| scene/Podium.tsx (63), podium.css (113), podium.test.tsx (58)                                                                                                                                                                                                                                           | `Podium`                                                                                                                                                                           | placed players, figure codes                                                |
| round/ResultStage.tsx (93), resultStage.css (48)                                                                                                                                                                                                                                                        | `ResultFrame` `middle` slot: podium plus the game's object beside it                                                                                                               | the game's reveal object                                                    |
| mind-games WinnersPanel.tsx (109), winners.css (115), winners.test.tsx (73)                                                                                                                                                                                                                             | `Podium` `winners` (figures, "You" first, "+N more" overlay through `dockedLayer` as a Ranking)                                                                                    | names, counts, "Nobody wins" sentence                                       |
| scene/CheerRow.tsx (98)                                                                                                                                                                                                                                                                                 | `winners` row                                                                                                                                                                      | the figures                                                                 |
| ResultScreen.tsx (138), RoomResult.tsx (182) + roomResult*.css (parts), ResultPieces.tsx (123), resultOwn.css, result.css, resultClosest.css, roomResultSide.css, resultBoard.css, resultLines.css, resultOwnPhone.css, mind-games ResultPanel.tsx + result.css + resultScene.css, dockedResult.test.ts | one `ResultFrame` composition with slots (headline, lines, podium, ranking, next); the three hand-wired layouts become one; the "restyle from outside" file (resultScene.css) goes | headline words, margin sentences, the proof text, each game's reveal object |

### Cases (6 files whole, 906 lines; about 86 partial)

| Row                                                                                       | Replaced by                                                                                                                                                              | The project still gives                |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| stage/Plaques.tsx (198), plaques.css (283), usePlaqueFit.ts (195), Plaques.test.tsx (132) | `Podium` `prizes` (the prize row: one plaque per prize, state text, winner with figure), balanced columns by CSS grid `repeat(auto-fit, …)`; its own fit hook is deleted | prize numbers, emblem art, state words |
| screens/Chronicle.tsx (70), detailPages.css 38-69 (~32)                                   | `Panel` per ended show + `prizes` rows for the winners                                                                                                                   | the proof foot, link, empty sentence   |
| screens/Result.tsx `Placings` (~17), result.css 26-62 (~37)                               | `prizes` inside `ResultFrame`'s `placings`; the owner on its own line is the row's two slots                                                                             | the winners' words                     |
| screens/Result.test.tsx (28)                                                              | the kit's tests                                                                                                                                                          | a test that the result shows the proof |

Stays: `Ceremony.tsx`, `EndShow.tsx`, `Confetti.tsx`, `ArtifactEmblem.tsx`, `ownerRule.ts`, the Result page's `Proof`,
`Reveal`, `AllCases`. Borderline, proposed to stay: `OwnerBadge.tsx` (87), `ownerBadge.css` (191), test (96): the winner
moment on the stage, not a placement (Q5).

### The website

0 files. `PollResults.jsx` is bars (a later "result bars" block); no podium.

## 4. What it deliberately does not do

- It does not decide who placed, nor sort, nor break ties; places and names are the server's.
- It never shows an empty step and never pads to three.
- It draws no figure, emblem or art: `figure` is the project's (the laugh keyframe is the block's, the figure is not).
- It has no text of its own (no "Winner", "Nobody wins", "+N more": the project gives the words).
- It is not a result page: the frame is. It has no headline, proof or "next" slot of its own.
- No confetti, no ceremony, no reveal timing (a stage's, Cases' `Ceremony`).
- No second measuring: heights come from `--fit`, rows from `leastRows`.

## 5. Open questions, each with a proposed answer

1. **Block or only a frame composition?** Proposed: a block (`Podium`) for steps/winners/prizes and the existing
   `ResultFrame` for the composition; Mini Games' three layouts become one frame, so no "ResultScreen" block is added.
2. **Steps on a phone.** Proposed: the `rows` form by container width (Bingo's rule: names whole), forced by a prop.
3. **Which of winners / prizes / steps is one block and which a part?** Proposed: one `Podium` root with three forms
   (`steps`, `winners`, `prizes`), sharing the place, name and figure slots; split later only if their props diverge.
4. **"+N more" overlay.** Proposed: a Ranking inside a Panel through `dockedLayer()`, not a new overlay; waits for the
   Dialog block if that gets a trap (Q of the Dialog design).
5. **Cases' OwnerBadge.** Proposed: stays; it is a winner moment on the stage.
6. **Heights.** Proposed: 1 : 0.75 : 0.6 of a `--fit`-based base height, as tokens, so a game may restyle them.
7. **Two people share first.** Proposed: both on the first step's height, the next step's number is the server's.
8. **Reduced motion.** Proposed: the laugh and any step rise are off under `prefers-reduced-motion`, tested.

## 6. What will prove it (not run here)

- **Usage note** in HANDBOOK "Building blocks" (For, The project gives, Watch for, Minimum space).
- **Minimum space:** steps form: three steps with the longest name on one line at the 14 px floor, 44 px for a
  "+N more" button; rows form: 3 rows of 36 px; the sweep's `shortBlocks` finds a podium under that.
- **Unit tests** (`src/react/Podium.test.tsx`): one placed player alone (no empty steps); three render 2-1-3 visually and
  1-2-3 in the DOM; equal places share a number; `own` sets `data-sk-own`; a fourth is not rendered; `winners` shows the
  given count and "+N more" with the project's label and calls back; `prizes` render state text as given; no text of the
  kit's own appears; the cheer keyframe is not applied under reduced motion (CSS test); every class and attribute `sk-`.
- **Showcase** (`?screen=blocks`, light and dark): one, two and three placed; a tie for first; viewer on each step; a
  long name; the rows form at 390 px; 36 winners with "+N more"; Cases-style prize row with 3, 6 and 12 prizes; inside a
  `ResultFrame`, dense and frameless.
- **Pictures** by the author at full size, light and dark, 1280 x 720 and 390 x 844, each of the above.
- **Sweep:** `shortBlocks`; axe (list semantics, contrast of the medal tokens in both themes); no clipped root by the name's ellipsis.
- **Adoption proof** (step 4): each project's listed files are deleted in the same change; Bingo's `WidePlacement` copy
  and Mini Games' three result layouts are gone, not kept beside the frame.
