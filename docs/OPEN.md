# Open

The short page over [BACKLOG.md](BACKLOG.md) part one, in order.

The size and layout freeze of 2026-12-09 ended with v0.63.0 (K176). Wishes wait for the owner. Since v0.66.11
the kit gets only fixes and simplification (K210).

- 5\. Adopt the kit: Bingo Royale pins v0.42.1 and is in production (2026-12-01); Mini Games and
  Seasonal Cases are adopted on their branches (v0.44.0 and v0.40.0), their `master` pins v0.18.0
  and v0.11.1; Seasonal Party none, as [ADOPTION.md](ADOPTION.md) plans it.
- 9\. React wrappers: `ChatDock` and the call slot are in the kit since v0.4.0, open until a game
  uses them (the chat frame's link, the dock's arrivals and `DockedScreen` are closed).
- 14\. Framing a host chat from another https origin (T412): deferred, decided 2026-11-23.
- 142\. Nightly mutation testing: not planned for any release (check tiers, K150; Stryker was not shown to run
  under 30 minutes): the owner's question whether to keep it.
- 143\. Player figure (K153): released in v0.57.0; open until the website hands the code to the games
  (`X-Acting-User-Figure`, the website's own task).
- 144\. Figure animations: wave, cheer, nod, jump, walk; reduced motion stands still (the static cheer pose is in v0.58.0).
- 145\. Season items to win for the figure: the owner decides the rules first.
- 146\. Season ring around the figure in season games.
- 148\. TypeScript 7: blocked until `typescript-eslint` supports it (Renovate #153; 2026-12-14: the lint of its pull request still stops with "typescript-eslint does not support TS 7.0").
- 158\. Fit: a refit costs about 300-600 ms of style work (Bingo 4399db7), stalling the drum's rAF loop and CSS animations during the ball draw: done when a signature change during the draw costs no drum frame. v0.64.1 (K184) cut the fit's part at the change to the round from about 1200 to 220-300 ms and an ordinary refit to 26-61 ms, with no change to how a screen looks; under 50 ms at a change of screen needs a change of how screens are sized: the owner's question.
- 166\. The sweep does not reach played states: done when the owner decides to build it.
- 168\. In a list with a sticky row, rows arriving above the reader move the list: done when the owner decides.
- 171\. Probe: some slices of a pass are still over 50 ms in a played match: done when none is, or the cause is shown to be the game's.
- 173\. Repair audit 2026-12-13, rework at the cause: planned as one rework after the three games have adopted v0.64.0.
- 177\. Two browser flakes of the nightly run, found while building v0.66.5: WebKit `cases.spec.ts` "the fold does
  not depend on the way to 1536 px" (once on CI, 10 of 10 pass locally) and Firefox `resultColumn.spec.ts` long
  boards at 32 px (passes alone): done when each is fixed at its cause or shown to be the runner's load. Measured in
  v0.66.5 in a Linux container (the runner's image, 2 CPUs, one worker): the WebKit fold differed by path once in 28
  runs with the current code (the one header 1504 px wide folded, a fresh load did not) and 0 in 8 with v0.66.4's
  `fitPage`, too few to say the release caused it; Firefox's 32 px placings passed 80 of 80; the browsers workflow was
  green on the last commit and red on the two before it (this fold once, Firefox's 32 px once). v0.66.7 (PR 200, CI run 50457051870): the same family failed once in Chromium (resultColumn long-board-multi 1280x720 at 32 px, "2 of the first 3" placings in sight, after 578 ms); 0 failures in about 1000 local Chromium runs of that file (258 at 6 workers, 125 of the one test, 480 at 16 workers). The cause is not shown: done when the family is fixed at its cause or shown to be the runner's load. The whole-rows specs that failed in v0.66.9 are gone with the cut (v0.67.0). Firefox `leastLine.spec.ts` fails on every CI run (v0.66.11 nightly, v0.67.1 branch runs 51316052568, 51323118209, 51333103015) and passes locally on Windows: the spec waits 5 s and reads the same numbers, least 80 for three rows that end at 60 with a strip of 22 (82 expected), so it is not a late font; cause not found (`src/leastRows.ts` `leastOf` reads the rows while the box is lifted and the copy hidden: the next step is to log `shown` there on a Linux Firefox).
- 179\. Mini Games' Seasonal Target player result stands at the floor 0.6 at 1280 x 630 and 1279 x 663 at 1.5 on
  some runs (its right column is 42 px over the room; the standings' tie order flipped the scale between 0.76 and
  0.60: the kit's cause, the pinned copy's room left out where the own row stood among the counted lines, is fixed
  in v0.67.1, `src/leastRows.ts`). The kit's part is finished (v0.66.11, BACKLOG 196: a game scroller takes the strip and sign at the floor;
  BACKLOG 176 is part of this entry): done when Mini Games has cut the column or decided otherwise, and the owner
  decides on the flush-bottom reading in `reachOf`.
- 233\. The sign's blur layer reaches 24 px below the box's edge (`--sk-sign-reach`, K226) and takes in what lies there:
  where a light panel lies right under a dark box (Mini Games' bomb-defusal waiting room over the call stand-in) the
  band behind the words is a little lighter than the room. Proposal: reach 8 px below, not 24, and judge the ghost of a
  half row again at the three windows; not done without the owner, as it trades a lighter band for a sharper edge row.
- 222\. Cases' result screens show "More below" over a blank band (K222; the sign is true, about 760 px lie below):
  the first part fills the box and the heading fold leaves a narrow empty band over which the sign stands
  (`css/frames.css`, `src/foldHeadings.ts`). Proposal: let the first part end one sign's height short so the next
  part's top shows above the sign; it lowers fit scales, so not done without the owner. Cases' registration page
  scrolling 5 px at 1280 x 630 (K221) is Cases' own. Checked again in v0.67.2 (the sign now needs real content
  below, K227): Cases' result screens still show it at all three windows, because the content below is real (the
  prizes' rows), so K227 does not remove it; the blank band over which it stands is the fold's.
- 191\. A column in the docked main follows the fit's scale but is not read by it (Mini Games' Mind Games host view):
  done when Mini Games puts the log column into the fitted root (owner answer of 2026-12-22; the kit's part is finished).
