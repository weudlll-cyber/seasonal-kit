# Open

The short page over [BACKLOG.md](BACKLOG.md) part one, in order.

**Freeze (owner decision of 2026-12-09, from v0.60.1):** the kit's sizes and layout are frozen until a game is in
production. A new size or layout wish goes to [BACKLOG.md](BACKLOG.md) marked "after the freeze"; a defect the
owner sees is still fixed.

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
- 148\. TypeScript 7: blocked until `typescript-eslint` supports it (Renovate #153).
- 149\. The frames' container steps keep px minima, not rem.
- 150\. A fit on the page itself (a box that is `<html>`) is not shown in a browser: the fit's proof holds the screen in a box.
- 154\. The kit's fit observer (`src/fit.ts:144`) still shows ResizeObserver loop notices with the "More below" watcher off (Cases, Mini Games, Bingo at the small sizes): done when 0 on all three games without a change to fit sizes. Cases b127fcb adds one at "start player registration", 390 x 844, depending on the order the screens run.
- 155\. The fit's first pass starts at the ceiling (Mini Games, Bomb at 1920 x 950: 5 px over for about 300 ms after load): done when no overflow at any moment after load on the three games, without a change to fit sizes.
- 157\. A pinned-row slot in the scroll box (`docs/notes/strip-room.md`; until then Mini Games pins at the top edge, Bingo fixes its own pin): done when the owner decides to build it.
- 158\. Fit: a refit costs about 300-600 ms of style work (Bingo 4399db7), stalling the drum's rAF loop and CSS animations during the ball draw: done when a signature change during the draw costs no drum frame.
- 159\. Fit: measuring the docked box, it misses a standings column past the fitted root's right edge (Bingo standalone spectator; `self: true` sees it): done when it finds it without `self: true`.
- 160\. Fit: a docked main box over by a few px gets its 22 px strip and scrolls more (Bingo, K170 by design): done when the owner decides or no such box is left.
- 161\. Fit: stale after a window resize, seen once at 1280 x 630 @ 1.5 (Bingo owner-view scenario), not reproduced: done when reproduced and fixed, or not seen for a release.
- 162\. After the freeze: `.sk-result`'s `overflow-wrap: anywhere` is inherited by game text in the result panel (Cases' owner names break mid-word): done when the owner decides and the kit has a test.
- 163\. After the freeze: at a 32 px root on a 320 px window `.sk-result-more`'s padding leaves 158 px of list and Cases' stage area is 93-125 px high at 320 x 568: done when the owner decides the padding there.
- 164\. The probe counts an open header menu as content under the sign (Bingo `website-header-menu`, 32 px root; cause `src/testing/probeSign.ts:54-56`, the menu `css/header.css:199-213` is meant to overlay): done when `signOverlaps` counts only what the sign covers.
- 165\. Parts that shrink without a stop point (the scroll box's height, the glossy ball, the tall phone's open chat, the chat bar's newest line): done when the owner has decided each (K171).
- 166\. The sweep does not reach played states: done when the owner decides to build it.
- 167\. Next kit order: a probe pass is long enough to stall a played match (Bingo median 722 ms, worst 2643 ms): done when it is under 50 ms there.
- 168\. In a list with a sticky row, rows arriving above the reader move the list: done when the owner decides.
- 169\. Next kit order: a played match's false findings (Bingo 255 of 444 are `textSizes`, many on allowed text): done when no allowed size is reported.
