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
- 154\. The kit's fit observer (`src/fit.ts:144`) still shows ResizeObserver loop notices with the "More below" watcher off (Cases, Mini Games, Bingo at the small sizes): done when 0 on all three games without a change to fit sizes.
- 155\. The fit's first pass starts at the ceiling (Mini Games, Bomb at 1920 x 950: 5 px over for about 300 ms after load): done when no overflow at any moment after load on the three games, without a change to fit sizes.
- 156\. E, a kit helper for whole-row floors that counts the strip (`docs/notes/strip-room.md`): done when the owner decides to build it.
- 157\. A pinned-row slot in the scroll box (`docs/notes/strip-room.md`; until then Mini Games pins at the top edge, Bingo fixes its own pin): done when the owner decides to build it.
