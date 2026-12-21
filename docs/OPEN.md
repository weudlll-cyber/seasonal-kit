# Open

The short page over [BACKLOG.md](BACKLOG.md) part one, in order.

The size and layout freeze of 2026-12-09 ended with v0.63.0 (K176). Wishes wait for the owner. **The kit
rests** until Bingo, Mini Games and Cases have adopted v0.64.0, except for a defect the owner sees (K179, K180).

- 5\. Adopt the kit: Bingo Royale pins v0.42.1 and is in production (2026-12-01); Mini Games and
  Seasonal Cases are adopted on their branches (v0.44.0 and v0.40.0), their `master` pins v0.18.0
  and v0.11.1; Seasonal Party none, as [ADOPTION.md](ADOPTION.md) plans it.
- 9\. React wrappers: `ChatDock` and the call slot are in the kit since v0.4.0, open until a game
  uses them (the chat frame's link, the dock's arrivals and `DockedScreen` are closed).
- 14\. Framing a host chat from another https origin (T412): deferred, decided 2026-11-23.
- 142\. Nightly mutation testing: planned for the next release (check tiers, K150).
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
- 176\. Mini Games' Seasonal Target result stands at 0.6 at 1280 x 630 and 1279 x 663 at 1.5 in their trial (not
  reproduced here: 1.04 and 1.06 on v0.66.4): done when Mini Games has measured it again on v0.66.4 and sent its
  match state, or it stands where its room allows. v0.66.5: with 30 bots in website-mode preview (host) 0.90 and
  1.10, as a member 0.93 and 1.05; the stand-in chat strip is 116 px, the real dock's, not 170. Mini Games' 0.76 and
  0.74 with 31 players, and a stand-in strip near 170 px, are not reproduced: done when Mini Games sends the exact
  state (screen, host or player, build and branch, which strip was measured).
- 177\. Two browser flakes of the nightly run, found while building v0.66.5: WebKit `cases.spec.ts` "the fold does
  not depend on the way to 1536 px" (once on CI, 10 of 10 pass locally) and Firefox `resultColumn.spec.ts` long
  boards at 32 px (passes alone): done when each is fixed at its cause or shown to be the runner's load. Measured in
  v0.66.5 in a Linux container (the runner's image, 2 CPUs, one worker): the WebKit fold differed by path once in 28
  runs with the current code (the one header 1504 px wide folded, a fresh load did not) and 0 in 8 with v0.66.4's
  `fitPage`, too few to say the release caused it; Firefox's 32 px placings passed 80 of 80; the browsers workflow was
  green on the last commit and red on the two before it (this fold once, Firefox's 32 px once). v0.66.7 (PR 200, CI run 50457051870): the same family failed once in Chromium (resultColumn long-board-multi 1280x720 at 32 px, "2 of the first 3" placings in sight, after 578 ms); 0 failures in about 1000 local Chromium runs of that file (258 at 6 workers, 125 of the one test, 480 at 16 workers). The cause is not shown: done when the family is fixed at its cause or shown to be the runner's load.
- 179\. Two things noticed while building v0.66.7: Mini Games' Seasonal Target player result needs 42 px less in its right column to leave the floor (the game's layout), and the flush-bottom reading in `reachOf` makes the used height dip at single scales (the part of it a screen depended on, a part below the scroller that holds it, is fixed in v0.66.7, `src/fitClip.ts`): done when Mini Games has cut the column or decided otherwise, and the owner decides on the rest of the reading.
- 182\. Two things left of the scroll rework (v0.66.8, K204): a touch that starts on the strip is not carried, and Bingo's held match DNSA9S was not rebuilt from the review tool (the swing is removed at its cause): done when Bingo has watched it on v0.66.8 and a phone has shown the touch, or the owner decides otherwise.
