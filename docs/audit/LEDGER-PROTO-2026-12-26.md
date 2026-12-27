# Ledger of the audit of proto/simple-fit, 2026-12-26

One row per file of `git diff --diff-filter=MA --name-only origin/master...origin/proto/simple-fit` (dist/ apart),
at `10619a2`. "Read" is whole unless said. Finding IDs are those of
[SIMPLER-PROTO-2026-12-26.md](SIMPLER-PROTO-2026-12-26.md).

| #   | File                                  | Read                                         | Result                                         |
| --- | ------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| 1   | CHANGELOG.md                          | lines 1-70 (Unreleased whole; rest searched) | H17                                            |
| 2   | css/fit.css                           | whole                                        | M2, S1, H3                                     |
| 3   | css/frames.css                        | whole                                        | M5, P2, S2, N1, H1, C3                         |
| 4   | css/scroll-box.css                    | whole                                        | C6, P1, S3, N2, H4, M2, C3                     |
| 5   | css/scrollbars.css                    | whole                                        | C4, H2                                         |
| 6   | docs/BACKLOG.md                       | lines 1-130 (rest searched)                  | H18                                            |
| 7   | docs/DECISIONS.md                     | whole                                        | H19                                            |
| 8   | docs/OPEN.md                          | whole                                        | H18                                            |
| 9   | docs/tools/sk-compare.md              | whole                                        | H2, H20                                        |
| 10  | showcase/axe.spec.ts                  | whole                                        | D8, S6                                         |
| 11  | showcase/main.tsx                     | whole                                        | M8, S6, H13                                    |
| 12  | showcase/pageFit.spec.ts              | whole                                        | T12, H14                                       |
| 13  | showcase/plain.spec.ts                | whole                                        | C26                                            |
| 14  | showcase/resultBox.spec.ts            | whole                                        | D9, C27, T16, H14, H22                         |
| 15  | showcase/shipped.ts                   | whole                                        | H13                                            |
| 16  | showcase/testing.spec.ts              | whole                                        | clean                                          |
| 17  | src/barFit.test.ts                    | whole                                        | T1, C17                                        |
| 18  | src/dockRoom.ts                       | whole                                        | clean (C11, C12 name constants it should hold) |
| 19  | src/drawingBox.test.tsx               | whole                                        | T11, C17, N9, H14                              |
| 20  | src/fit.test.ts                       | whole                                        | T3, T4, C18, C22                               |
| 21  | src/fit.ts                            | whole                                        | M1, D1, D2                                     |
| 22  | src/fitMeasure.test.ts                | whole                                        | S7, D3                                         |
| 23  | src/fitMeasure.ts                     | whole                                        | M3, C1, D3, H5                                 |
| 24  | src/fitPage.test.ts                   | whole                                        | C23, H14                                       |
| 25  | src/fitPage.ts                        | whole                                        | C2                                             |
| 26  | src/fitScroll.test.ts                 | whole                                        | T8, C21                                        |
| 27  | src/fitScroll.ts                      | whole                                        | C7, D4                                         |
| 28  | src/fitSettle.test.ts                 | whole                                        | T7, N10, C21                                   |
| 29  | src/fitSettle.ts                      | whole                                        | N3                                             |
| 30  | src/leastRows.test.ts                 | whole                                        | T2, C20                                        |
| 31  | src/leastRows.ts                      | whole                                        | C1, C9, C10, N5                                |
| 32  | src/react/CallSlotBox.tsx             | whole                                        | M10 (shared with SharedCall)                   |
| 33  | src/react/DockedScreen.tsx            | whole                                        | C11, C12, S5, H1, H8                           |
| 34  | src/react/MenuFold.tsx                | whole                                        | H10                                            |
| 35  | src/react/ResultFrame.tsx             | whole                                        | M7, M9, S5, H1, H9                             |
| 36  | src/react/ScrollBox.tsx               | whole                                        | D6, M9, H13                                    |
| 37  | src/react/SharedCall.tsx              | whole                                        | M6, M10, S5, H10                               |
| 38  | src/react/index.ts                    | whole                                        | H13                                            |
| 39  | src/react/newParts.test.tsx           | whole                                        | T5, D6                                         |
| 40  | src/react/useLeastRows.ts             | whole                                        | M1, M4, N6                                     |
| 41  | src/react/usePlacingsFloor.test.tsx   | whole                                        | T10                                            |
| 42  | src/react/useResultBox.test.tsx       | whole                                        | H14                                            |
| 43  | src/react/useResultBox.ts             | whole                                        | P3, H1, H10, C14                               |
| 44  | src/refit.test.ts                     | whole                                        | C18                                            |
| 45  | src/refit.ts                          | whole                                        | clean (M1's hearers are elsewhere)             |
| 46  | src/sheetLeast.ts                     | whole                                        | M3, C8, C12, S4, N4, H7                        |
| 47  | src/testing/compareCaptureRun.test.ts | whole                                        | T15                                            |
| 48  | src/testing/compareImages.test.ts     | whole                                        | clean                                          |
| 49  | src/testing/playCompare.test.ts       | whole                                        | S9                                             |
| 50  | src/testing/playCompare.ts            | whole                                        | N8, H13                                        |
| 51  | src/testing/probe.ts                  | whole                                        | C16, S5, H1, H11                               |
| 52  | src/testing/probeSteps.test.ts        | whole                                        | clean                                          |
| 53  | src/testing/screens.test.ts           | whole                                        | T14 (real-time wait)                           |
| 54  | src/testing/sweep.test.ts             | whole                                        | C24, C25, T13                                  |
| 55  | src/testing/sweepChecks.test.ts       | whole                                        | C24                                            |
| 56  | src/testing/sweepFloors.test.ts       | whole                                        | C24, C25, S9                                   |
| 57  | src/testing/sweepFloors.ts            | whole                                        | C14, H13                                       |
| 58  | src/testing/sweepLines.test.ts        | whole                                        | C24                                            |
| 59  | src/testing/sweepLines.ts             | whole                                        | clean                                          |
| 60  | src/testing/sweepMotion.test.ts       | whole                                        | T14, T17, H16                                  |
| 61  | src/testing/sweepMotion.ts            | whole                                        | D7, H1, H12, H16                               |
| 62  | src/testing/sweepResult.test.ts       | whole                                        | H14                                            |
| 63  | src/testing/sweepResult.ts            | whole                                        | C13, C15, N7                                   |
| 64  | src/testing/sweepShard.test.ts        | whole                                        | C24                                            |
| 65  | src/testing/sweepFloorsCount.test.ts  | whole                                        | D10, D11                                       |
| 66  | src/viewMarks.test.ts                 | whole                                        | T6, C17, C2                                    |
| 67  | src/viewMarks.ts                      | whole                                        | C2, D5, H6, H10                                |
| 68  | tests/contrast.test.ts                | whole                                        | H14                                            |
| 69  | tests/css-literals.test.ts            | whole                                        | S8, H15                                        |
| 70  | tests/css-vars.test.ts                | whole                                        | T9                                             |
| 71  | tests/fit-guarantee-css.test.ts       | whole                                        | H14, H23                                       |

## Completeness check

`git diff --diff-filter=MA --name-only origin/master...origin/proto/simple-fit -- . ':!dist'` lists 71 files. The
ledger has 71 rows numbered 1 to 71, one per listed file, none twice. The four reading groups held 15 (css, fit core),
16 (react parts, testing tools), 17 (unit tests) and 23 (testing tests, specs, docs) files: 15 + 16 + 17 + 23 = 71.
Files without a finding: showcase/testing.spec.ts, src/dockRoom.ts, src/refit.ts, src/testing/compareImages.test.ts,
src/testing/probeSteps.test.ts, src/testing/sweepLines.ts (6; `dockRoom.ts` and `refit.ts` are the sources of
findings that sit in other files).
Partly read at the audit: rows 1 and 6 (the lines the branch did not change are released history). Both were read
whole afterwards, in follow-on 3: CHANGELOG.md (4,760 lines) and docs/BACKLOG.md (560 lines), with what they added
named in SIMPLER's "Read of the two long files".
Findings outside the list, found on the way and recorded in SIMPLER: `src/px.ts:7`, `css/dock.css:24,34`,
`src/react/scrollingMark.ts:12`, `src/testing/probeBase.ts:56`, `src/testing/probeCover.ts:12`,
`src/react/CallFrame.tsx`, `src/testing/playProbe.ts:63`, `.github/workflows/mutation.yml:50`.

## Files the diff has gained since the audit

The same command now lists more files than the 71 rows (`node` over the ledger's rows and the command's output: 71
rows, none gone, the rest new to the list). They entered the diff in follow-on 3 and are not audit reads; each is
named for the finding or piece that changed it. The two audit documents are themselves in the diff.

- Piece 4 and piece 6: `src/react/CallViewFrame.tsx`, `src/react/callViewFrame.test.tsx`, `src/react/CallFrame.tsx`
  (M10), `src/styleOver.ts`, `src/styleOver.test.ts` (M3), `src/react/usePlacingsFloorOwn.test.tsx`,
  `src/react/resultFloors.ts` (K262), `css/frames-base.css`, `css/dock.css` (the places gap, H1), `tests/result-shape-css.test.ts`,
  `showcase/BoxedResults.tsx`, `showcase/Fixtures.tsx`, `showcase/Headers.tsx` (S6), `showcase/cases.spec.ts`,
  `showcase/looks.spec.ts`, `showcase/ownRoom.spec.ts`, `showcase/showcase.spec.ts` (piece 1 and 6 pictures).
- Findings outside the audited list, closed in follow-on 3: `src/px.ts` (D12), `src/react/scrollingMark.ts` (H2),
  `src/testing/probeBase.ts` (H12), `src/testing/playProbe.ts` (C16), `.github/workflows/mutation.yml` (H21).
- Piece 5 edits to files that had no finding row: `css/dock-bar.css` (S8/H15 comment), `src/react/useHeaderFold.ts`
  (C2), `src/testing/compareCapture.ts` (C2), `src/testing/sweep.ts` (C2).
