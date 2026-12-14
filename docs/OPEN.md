# Open

The short page over [BACKLOG.md](BACKLOG.md) part one, in order.

The size and layout freeze of 2026-12-09 ended with v0.63.0 (K176). Wishes wait for the owner. **The kit
rests** until Bingo, Mini Games and Cases have adopted v0.63.2, except for a defect the owner sees (K179).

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
- 149\. The frames' container steps keep px minima, not rem.
- 150\. A fit on the page itself (a box that is `<html>`) is not shown in a browser: the fit's proof holds the screen in a box.
- 157\. A pinned-row slot in the scroll box (`docs/notes/strip-room.md`; until then Mini Games pins at the top edge, Bingo fixes its own pin): done when the owner decides to build it.
- 158\. Fit: a refit costs about 300-600 ms of style work (Bingo 4399db7), stalling the drum's rAF loop and CSS animations during the ball draw: done when a signature change during the draw costs no drum frame.
- 160\. Fit: a docked main box over by a few px gets its 22 px strip and scrolls more (Bingo, K170 by design): done when the owner decides or no such box is left.
- 161\. Fit: stale after a window resize, seen once at 1280 x 630 @ 1.5 (Bingo owner-view scenario), not reproduced: done when reproduced and fixed, or not seen for a release.
- 162\. Wish: `.sk-result`'s `overflow-wrap: anywhere` is inherited by game text in the result panel (Cases' owner names break mid-word): done when the owner decides and the kit has a test.
- 163\. Wish: at a 32 px root on a 320 px window `.sk-result-more`'s padding leaves 158 px of list and Cases' stage area is 93-125 px high at 320 x 568: done when the owner decides the padding there.
- 166\. The sweep does not reach played states: done when the owner decides to build it.
- 168\. In a list with a sticky row, rows arriving above the reader move the list: done when the owner decides.
- 171\. Probe: some slices of a pass are still over 50 ms in a played match: done when none is, or the cause is shown to be the game's.
- 172\. Result headline: a name after a long sentence can be hidden: done when the owner decides.
- 173\. Repair audit 2026-12-13, rework at the cause: planned as one rework after the three games have adopted v0.63.2.
- 174\. Probe: findings during motion, three faults it missed, a possible fit gap: a tooling-only order of its own after the v0.63.x releases.
