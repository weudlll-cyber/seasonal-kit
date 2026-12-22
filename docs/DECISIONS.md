# Decisions

The owner's decisions that govern the kit, as dated facts. Only the owner makes them; a change to
one is a new dated entry here, in the same commit as the work it governs ([CLAUDE.md](../CLAUDE.md)).

## 2026-11-20

- **K1 — One kit for all games.** There is one shared kit for every Seasonal game. It is its own
  public GitHub repository, `weudlll-cyber/seasonal-kit`, with the package name `@seasonal/kit`.
  Each game consumes it as a git dependency pinned to a version tag. A game moves to a new kit
  version only with the owner's approval.
- **K2 — A stricter standard.** The kit is held to a stricter standard than any single game in
  security, hygiene, docs and tests, because every game depends on it.
- **K3 — The website owns the season colours.** The website (`seasonal-entertainment`) stays the
  single source of the season colours: `client/src/styles/tokens.css`, lines 16–19 on its
  master. The kit copies them. Its CI fails when the copy differs from the site's master.
- **K4 — Seasonal Party's frame comes from the kit.** Seasonal Party keeps its island look and its
  round font only inside the play field. The frame around it comes from the kit: bars, chat,
  start card, result page and fonts. Its season colours are the website's.
- **K5 — Server sign-in and 2FA later.** Server sign-in and 2FA go into the kit later, as their
  own carefully reviewed step. That step takes the more complete of the Bingo and Mini Games
  versions, plus whatever only the other has.
- **K6 — A reserved call-view slot.** The layout reserves a slot for a later call view. Building
  it is a later step: the website is finalising the call view's placement and size now.
- **K7 — The `sk-` prefix.** Shared CSS classes and keyframes use the prefix `sk-`. It replaces
  `sbr-` and `smg-` in shared parts only; a game's own parts keep its prefix.
- **K8 — The Luxora Grotesk font ships in the kit.** The Seasonal Tokens project bought the
  font. It may be used and shipped in the kit. It is not covered by the kit's AGPL licence
  (licence note: [fonts/README.md](../fonts/README.md)). This closes kit BACKLOG 7.
- **K9 — All five Luxora weights.** The owner confirmed that `css/fonts.css` declares all five
  Luxora Grotesk faces: Book 400, Regular 500, Bold 700, Italic 400 and Light Italic 300.
- **K10 — The first security pass.** The owner confirmed the security pass in PR #3
  ([security-pass.md](security-pass.md)) as the one that closes BACKLOG 6.
- **K11 — The licence stays.** The owner confirmed that `package.json` keeps the licence
  `AGPL-3.0-or-later`. The font exception is stated in [fonts/README.md](../fonts/README.md),
  [README.md](../README.md) and [SECURITY.md](../SECURITY.md).
- **K12 — PR #4.** The owner confirmed PR #4 (the v0.2.0 delivery proof, docs only), which the
  owner merged without a review, before master was protected.
- **K13 — Master is protected.** Since 2026-11-20, `master` has branch protection. The required
  checks are `verify`, `osv-scanner`, `gitleaks`, `docs` and `analyze` (CodeQL), each one reported
  by GitHub Actions, and the branch must be up to date. Every change goes through a pull request,
  with 0 required approvals: the owner approves and merges. Unresolved conversations block a
  merge. The rules apply to admins too. Force pushes and deletion of the branch are not allowed.
  Since 2026-11-21 `showcase` is the sixth required check (K19).

## 2026-11-21

- **K14 — The fit floor is per game.** Seasonal Mini Games keeps 13 px body text, with its O111
  floors: 24 px display values, 22 px rows and 40 px phone touch targets. Seasonal Bingo
  Royale keeps 14 px. The kit never lets a game's floor go below what that game has today, and a
  test enforces it (`tests/fit-floors.test.ts`). Decided 2026-11-28, for every game, no
  game-specific exceptions: one scale floor for all games, 0.6. The owner lowers Seasonal Bingo
  Royale's scale floor on purpose, from 1, so "never below what the game has today" does not refuse
  it. Only the scale changes: each game's text, display, row, target and badge floors stay.
  Decided 2026-11-30, for every game: one set of floors for all games, no game-specific values:
  text 14 px, display 24 px, row 22 px, touch target 44 px (24 px in a dense list, K117), badge
  14 px, scale 0.6. This lowers nothing and raises Seasonal Mini Games' text from 13 to 14 px,
  its touch target from 40 to 44 px and its badge from 12 to 14 px.
  Decided 2026-11-30 too, for every game: the text and row floors follow the reader's root font (as
  in v0.42.0); the target floor does not. A target is at least 44 px (24 px inside the dense list,
  K117; never under 24 px, K33) at every root font, and grows beyond that only as far as its own
  text needs, so its text always fits whole.
- **K15 — The unattended chain of 2026-11-21 is approved as written.** That includes merging
  each piece's PR once every required check is green, and cutting its tag. No game repository
  is changed: adopting the kit in a game needs the owner.
- **K16 — Screenshots are not committed and do not pile up.** The showcase's screens stay local
  in a git-ignored folder, and each run deletes the previous run's ([SHOWCASE.md](SHOWCASE.md)).
- **K17 — Every game sandboxes the website chat frame (D1).** The chat frame always carries
  `sandbox="allow-scripts allow-same-origin allow-forms allow-popups"`. The kit's
  `WebsiteChatFrame` has no option to turn it off (v0.9.0).
- **K18 — Bingo moves to the docked layout, after a sweep (D2).** Seasonal Bingo Royale moves to
  the docked chat strip, the start card and the game bar with focus mode. Before the owner
  tests it, a check at the sweep sizes must pass: desktop 1280×720, 1366×768, 1536×768,
  1440×900, 1900×860 and 1920×1080; phone 375×667, 360×780, 390×844 and 430×932; each in light
  and dark ([ADOPTION.md](ADOPTION.md)).
- **K19 — `showcase` is a required check (D3).** The showcase's Playwright and axe run is the
  sixth required check on `master` (K13).
- **K20 — Recovery codes are HMAC-SHA-256 with a server key (D4).** A game passes the key; it is
  never in a repository. A legacy SHA-256 hash still verifies, and both are compared in
  constant time (v0.9.0).
- **K21 — Bingo's header becomes the shared header (D5).** The app header that Seasonal Bingo
  Royale's test server shows is the kit's `AppHeader` for every game (v0.9.0).
- **K22 — Non-ASCII usernames are handled correctly (D6).** The kit decodes the website's
  identity headers as the website encodes them. A name it cannot decode gives no identity,
  never a garbled name (v0.9.0).
- **K23 — A full audit after v0.9.0 (D7).** A full audit of the kit follows v0.9.0, with one
  independent reviewer per area. The night chain of 2026-11-21/22 that runs it is approved as
  written, merges and tags included.

## 2026-11-22

- **K24 — The repository's GitHub settings.** The settings proposed by the audit of 2026-11-22
  are applied: merge commits only, the branch deleted after a merge, `v*` tags that can be
  neither moved nor deleted, vulnerability alerts on, no wiki and no Projects, actions pinned to
  commit SHAs. There is no CODEOWNERS file. The settings as read back are in
  [RELEASING.md](RELEASING.md).
- **K25 — Planning moved to the Seasonal Entertainment planning chat.** Since 2026-11-21 the kit
  is planned there; its decisions are recorded here as before ([CLAUDE.md](../CLAUDE.md)).
- **K26 — The font question of the audit is closed.** The Luxora Grotesk files stay in the kit
  as they are; K8 and K9 are unchanged (audit 2026-11-22, B8).
- **K27 — Legacy recovery codes keep working.** Recovery codes stored as plain SHA-256 stay
  valid with no end date, and no game sets a deadline for them (K20 keeps them verifying).
- **K28 — Seasonal Cases takes v0.10.0.** Seasonal Cases moves to the kit's v0.10.0 once it is
  released ([ADOPTION.md](ADOPTION.md)); its repository is not touched from here.
- **K29 — Keyboard, focus and API fixes go into v0.10.0.** The audit's keyboard and focus
  fixes (B7) and its API cleanup (B4) are both part of v0.10.0, before any game adopts the kit:
  the header menu closes when the focus leaves it and returns the focus after a page change;
  the tab order follows the order shown; one kit focus ring; the phone chat sheet takes and
  returns the focus; 44 px targets, the back link included; nothing scrolls sideways at 320 px;
  the header's background is contrast-checked. `connectCall` and `CALL_SLOT` stay exported:
  BACKLOG 8 needs them.
- **K30 — v0.10.1 is released unattended.** The owner approved (2026-11-22) merging and
  releasing v0.10.1 in the night without a morning look, because nothing in it is visible to
  players: once all six required checks are green, the release PR is merged, tagged and its
  delivery proven, and the delivery record's PR is merged once its checks are green.
- **K31 — Data attributes take the prefix too.** Every data attribute the kit sets or reads is
  `data-sk-` prefixed, as K7 has it for classes and keyframes; tests/prefix.test.ts checks both.
  `data-testid` (the testing library's) and `data-theme` (the website's) stay as they are
  (v0.10.1, audit 2026-11-22 "Noted, not changed").
- **K32 — The games' requests go into the kit.** The requests Bingo Royale (R1–R4), Seasonal
  Party and Seasonal Cases (20, 23, 24, 32, 36) made of the kit are built into it, in v0.11.0:
  the back link's space, the game bar on narrow phones, a header that folds when its items do
  not fit, a rate limiter whose rule can change at runtime, a result panel, the dock reserve
  without chat, the unread count on the bar's chat button, a bar toggle, and a local-only chat
  frame for another origin.
- **K33 — 24 px is the least pointer target in every game.** WCAG 2.5.8's 24 × 24 CSS px (or
  that much room around a target) is the minimum for every pointer target in every game; the
  phone touch-target floors of 40 px (Mini Games) and 44 px (the others) stay as they are. The
  kit holds it as `MIN_POINTER_TARGET` and `--sk-min-target`, and the showcase's axe run checks
  `target-size` (v0.11.0).
- **K34 — The season feed gets a kit reader.** The website's `GET /api/public/season` (version 1:
  `inSeason` and `halvingDays`) is read through one reader in the kit, `seasonFeedReader` in
  `/server`, server to server and with the game's own guarded fetch, instead of each game reading
  it its own way (v0.11.0).
- **K35 — A handbook for building a game lives in the kit.** How a Seasonal game is built (how
  we work, the repository and its kit pin, security, hygiene, tests, docs, the kit parts every
  game uses, and a short summary of embedding that links the website's own docs) is one
  document, [HANDBOOK.md](HANDBOOK.md), linked from the README. Each rule there names where it
  is enforced (v0.11.0).
- **K36 — v0.11.0 is released unattended.** The owner approved (2026-11-22) merging and
  releasing v0.11.0 in the night without a morning look: nothing changes for players until a
  game moves to it with the owner's word. Once all six required checks are green the release PR
  is merged, tagged and its delivery proven, and the delivery record's PR is merged once green.

## 2026-11-23

- **K37 — The peer dependencies are ranges.** `react` and `vite`, the kit's two optional peers,
  are caret ranges from the version the kit is tested with (`^19.3.1`, `^8.3.4`), not exact
  versions, so a game on a later minor or patch installs the kit with npm as with pnpm. The
  kit's own devDependencies stay exact and must meet the range. Renovate never bumps a peer on a
  minor, patch or pin; a new major widens the range (v0.11.1,
  [DELIVERY.md](DELIVERY.md), [RELEASING.md](RELEASING.md)).
- **K38 — Renovate never updates Node.** `engines.node` stays `>=22` and `.nvmrc` stays `22`;
  the two name the same major and change together, by hand, in a reviewed PR. Renovate's npm and
  nvm managers leave `node` alone (v0.11.1, [RELEASING.md](RELEASING.md)).
- **K39 — The back link has a place in `GameBar` for focus mode** (decided 2026-11-23). A game
  may pass `back` to its bar: the shell's back link (`BackLink`, reused) at the start of the row,
  arrow and words on a desktop, the arrow alone on a phone with the words as its name, so it
  fits beside the season pill. Without the prop the bar is unchanged (v0.12.0).
- **K40 — The header may always fold below a given width** (decided 2026-11-23, Bingo's wish,
  [BACKLOG.md](BACKLOG.md) 15). An opt-in `AppHeader` option, on top of the measured fold,
  planned for v0.13.0.
- **K41 — `--sk-floor-text` has a default outside `fit.css`** (decided 2026-11-23, Bingo's wish,
  BACKLOG 16). The kit's header, bar and dock get a text floor without loading `fit.css`; where
  it is loaded its values win. Planned for v0.13.0.
- **K42 — A one-column or reveal-only `ResultFrame` waits for the check** (decided 2026-11-23,
  Bingo's wish, BACKLOG 17). It is decided together with the middle part (BACKLOG 12), after
  both are checked against Bingo, Mini Games and Cases.
- **K43 — The theme toggle stays last in the header's row** (decided 2026-11-23, Bingo's wish,
  BACKLOG 18). The kit has no configurable order; Bingo aligns to the kit later.
- **K44 — The call view is framed in the slot, sandboxed like the chat** (decided 2026-11-24,
  v0.13.0, BACKLOG 8). With a call id the dock's slot frames the website's
  `/embed/call/<id>?theme=` and nothing otherwise. The frame allows `autoplay; fullscreen` and
  nothing more, and is sandboxed as the chat's frame is (K17) plus `allow-popups-to-escape-
sandbox`, so that "Open the call page" opens `/calls/<id>` as an ordinary page of the site in
  a new tab. The extra token is the one point beyond the chat's sandbox and is open to the
  owner's review.

## 2026-11-24

- **K45 — The shared tokens are `--sk-` prefixed** (v0.14.0, BACKLOG 11). All 49 custom
  properties of `css/tokens.css` take the prefix (`--color-text` is `--sk-color-text`), as K7 has
  it for classes and K31 for data attributes, so they cannot clash with a game's own. `--fit` is
  the one unprefixed property the CSS reads: a game's element carries it, set by `src/fit.ts`.
  The season colours keep the website's names on the website's side: the season check compares
  the kit's `--sk-color-spring` with the site's `--color-spring`. A break for every game, so it
  is released only after the owner's review.
- **K46 — Sign-in failures are braked with `FailureBrake` in every game** (decided 2026-11-24,
  v0.15.0; Seasonal Cases BACKLOG 49, its D51 and D55). `braked(key)` looks without counting,
  so a route refuses before the password check, and `failed(key)` counts one wrong password; a
  success is not counted. The rules and the keys (an account, an address range) stay in each
  game. Bingo moves its login limits onto it at its next kit adoption, and Cases replaces its own
  copy of the class with the kit's.
- **K47 — There is no merged single-card `ResultFrame` option** (decided 2026-11-24, v0.15.0;
  [concepts/result-frame.md](concepts/result-frame.md) point 4). Bingo shows its result like the
  other games, the first part and "more" as the kit lays them out, and at its next kit adoption
  drops its own `results.css` overrides of the kit's result classes.
- **K48 — `StartCard` passes the fit options through** (decided 2026-11-24, v0.16.0; Mini Games
  T404 and T423). One optional prop, `fit`, of the existing `FitOptions` type, goes to
  `useFitScale` as it is, so a game can ask the start card to fit again once web fonts have
  loaded (`afterFonts`). Without it the card is as before. Mini Games drops its own font-load
  counting on the start card at its next kit adoption.
- **K49 — The website keeps its own sign-in brake and does not move to `FailureBrake`** (decided
  2026-11-24; BACKLOG 19). `seasonal-entertainment` already counts only failed sign-ins and refuses
  before the password check (`server/src/http/rateLimit.js`, `skipSuccessfulRequests`; limits in
  `server/src/config.js`: 10 failures per address and 10 per username in 15 minutes), and it does
  not depend on the kit at all. Revisit if the website ever takes the kit.
- **K50 — The open phone sheet is never taller than the space visibly left above the bar** (decided
  2026-11-24, v0.17.0; Mini Games on Chrome Android with a large system font). `dvh` does not
  shrink for the on-screen keyboard and `rem` grows with the font, so the sheet's wished height
  (`min(60dvh, 30rem)`) is capped by `--sk-visible-height` minus the dock's own height, its margin
  and the gap (`css/dock.css`). The head with Close and the bar stay visible; the messages shrink
  and scroll inside. Without `DockedScreen` there is no such property and the wish decides as
  before. No game needs to change.
- **K51 — Every kit release updates `HANDBOOK.md`** (decided 2026-11-24). A release whose parts or
  rules change updates [HANDBOOK.md](HANDBOOK.md) in the same PR; [RELEASING.md](RELEASING.md)
  step 1 says so.
- **K52 — Every handbook rule names its check** (decided 2026-11-24). We work economically, but
  everything that can sensibly be proven by a test is. A row of the handbook names the test or
  CI job that holds its rule; where a test makes no sense, the row says why and that review
  checks it.
- **K53 — Every game speaks English to its players** (decided 2026-11-24). Every text a player
  reads is English, in every game of the kit; the handbook says so.
- **K54 — Every game is licensed AGPL-3.0-or-later** (decided 2026-11-24). Each game's repository
  carries the AGPL's text in `LICENSE` and `"license": "AGPL-3.0-or-later"` in `package.json`, as the
  kit does; the Luxora Grotesk font stays outside it (K8). On 2026-11-24 the kit, Mini Games,
  Bingo Royale, Cases, Seasonal Party and the website all carry it (read from their `master`).
- **K55 — `ResultFrame` passes the fit options through** (decided 2026-11-24, v0.18.0; Mini Games
  T423). The same optional prop as `StartCard`'s (K48): `fit`, of the existing `FitOptions` type,
  goes to `useFitScale` as it is. Without it the frame is as before. Mini Games drops `useFontLoads`
  from the result frame's signature at its next kit adoption.
- **K56 — The header shows a member's step badges, in the kit's `Step` shape** (decided 2026-11-24,
  v0.19.0; Seasonal Cases: no game-side stand-in). `HeaderAccount` has an optional `steps`, a list
  of the `Step` the server's `identityFrom` already gives (`ladder`, `name`, `icon`); the shape and
  the one check of the icon address, "/media/step-icons/<32 hex>.webp", moved to `src/stepShape.ts`
  (no server code), which the server and the header both import, and the server entry exports
  the types unchanged. The chip draws at most three icons, 1.25rem square, each named by its
  step, only for an address that passes the check; any other address is dropped. Empty or
  missing: the header is as before.
- **K57 — The kit is held to the strictest standard of every Seasonal project** (decided
  2026-11-24). A deep audit ran in the night of 2026-11-24/25 ([AUDIT-2026-11-25.md](AUDIT-2026-11-25.md),
  [NIGHT-2026-11-25.md](NIGHT-2026-11-25.md)): what changes nothing a game sees is fixed with a test that
  fails first; what would change behaviour, a public name or a default is recorded with a proposal
  for the owner (BACKLOG 26), never changed. The result is released as v0.19.1.
- **K58 — The owner's answers on four proposals of the 2026-11-25 audit are built** (decided 2026-11-25,
  v0.20.0; A-01, A-02, A-17, A-29 of [AUDIT-2026-11-25.md](AUDIT-2026-11-25.md)). The copyright holder of
  the font files, read from their own name table, is recorded in `fonts/README.md` (Fontastica, 2021).
  A `BarAction` may carry `controls`, written as the button's `aria-controls`. The call frame has
  `referrerPolicy="strict-origin"`, as the chat frame has. `package.json` has
  `"sideEffects": ["**/*.css"]`, and the delivery proof shows that a consumer's bundle keeps the
  kit's CSS.
- **K59 — Two proposals of the audit are declined** (decided 2026-11-25). A-03: `useFitScale` and
  `watchFit` keep their positional arguments; an options object is considered when another option is
  needed. A-05: the local branch `worktree-agent-a459ae22b757ed187` and `.claude/worktrees/` stay
  untouched.
- **K60 — The kit's CSRF check refuses a write that names neither its origin nor its site** (decided
  2026-11-25, v0.21.0; Seasonal Cases' planning). A state-changing request (anything but GET, HEAD
  and OPTIONS) with no `Origin` and no `Sec-Fetch-Site` is refused. It also refuses one whose
  `Sec-Fetch-Site` is present and is neither `same-origin` nor `none`, and one whose `Origin` host is
  not the request's own host as the game sees it behind the website's proxy (a forwarded host is trusted
  only from the configured proxy). This covers what Cases' `sameSiteWrites` does (`app.ts:125-136`) and
  is stricter on the missing `Origin`.
- **K61 — The kit ships a backup and restore script** (decided 2026-11-25, v0.21.0; the night chain, from
  [concepts/shared-server-parts.md](concepts/shared-server-parts.md) section 1). `ops/backup.sh`,
  `ops/pull-backups.sh` and `ops/pull-backups.ps1` are in the package: Bingo Royale's rehearsed backup
  made to take its settings from `SK_BACKUP_*` variables, with Mini Games' restore drill. Encrypted with
  age to the operator's public key, 14 newest and 8 weekly kept, a restore that refuses another
  environment's backup, in one transaction. No secret, key or dump is printed. It runs only when a game
  runs it; no game changes until it adopts. Seasonal Cases has no backup today and takes this first
  ([OPERATIONS.md](OPERATIONS.md)).
- **K62 — The kit ships a guarded fetch** (decided 2026-11-26, v0.21.0; the night chain, from
  [concepts/shared-server-parts.md](concepts/shared-server-parts.md) section 2). `guardedFetch(options)`
  and `isPublicAddress` are in `@seasonal/kit/server`, from Mini Games' `safeFetch` and `safePost`:
  https only, every address the host resolves to must be public (IPv4 and IPv6, an IPv4-mapped one in
  its dotted or hex form judged as its IPv4), checked inside the socket's own lookup so a second,
  different DNS answer cannot pass, no redirects, a 5 s timeout over the whole exchange and a 64 KiB
  limit, both options. `seasonFeedReader` keeps taking a fetch from the game and documents this one.
  Found while generalising: Mini Games' mapped-address match sees only the dotted form, and the URL
  parser writes `[::ffff:127.0.0.1]` as `[::ffff:7f00:1]`, so a literal in that form passes there; the
  kit's check does not miss it (reported to the owner, Mini Games is read-only from here). No game
  changes until it adopts.
- **K63 — The kit ships the session cookie, the CSRF write check and the security header set**
  (decided 2026-11-26, v0.21.0; the night chain, from
  [concepts/shared-server-parts.md](concepts/shared-server-parts.md) sections 3 and 4). In
  `@seasonal/kit/server`, framework-free, no dependency: `sessionCookie` and `sessionCookieOptions`
  (Bingo's: `__Host-` or `__Secure-` name, `HttpOnly`, `SameSite=Lax`, `Max-Age` equal to the
  session's absolute length, so Mini Games' fixed 30 days is not copied); `writeCheck` (K60: Cases'
  `sameSiteWrites`, a write with neither `Origin` nor `Sec-Fetch-Site` refused, the forwarded host
  believed only from `trustedProxies`, the TCP peer, as the identity checks do); `securityHeaderSet`,
  `renderPolicy` and `securityHeadersHook` (Bingo's strict policy, Mini Games' configurable ancestors
  and admin rules; `script-src 'self'` always, `style-src 'self'` unless `inlineStyles`;
  `frame-ancestors` the game's own origin, which is the website's, in website mode, where an embed
  allowlist is refused; **no HSTS in any mode**: the website sends it in website mode, the TLS proxy
  standalone). A game's CSRF token stays and is a second layer. No game's headers or cookie change
  until it adopts.
- **K64 — The kit settles the health routes and ships the readiness answer** (decided 2026-11-26,
  v0.21.0; the night chain, from [concepts/shared-server-parts.md](concepts/shared-server-parts.md)
  section 5). `HEALTH_PATHS` is `/healthz` (liveness, `{ status: 'ok' }`) and `/readyz`: the names
  Bingo Royale and Mini Games already share and their installers probe. `readiness(probe, { timeoutMs,
extra })` gives 200 `{ status: 'ready' }` or 503 `{ status: 'unavailable', reason: 'database' }` with
  the error beside the body, never in it; Mini Games' website-feed field is `extra`. The per-address
  limit (Bingo's `openRouteLimit`) and the route registration stay in each game. Seasonal Cases' `/api/health`
  and `/api/ready` move to these names when it adopts, with its installer's probe.
- **K65 — The fixes from Seasonal Cases' measurements** (decided 2026-11-25 in Cases' planning,
  built 2026-11-26, v0.22.0). Cases' own CSS patches on its kit adoption (shell.css 195 and 204,
  moments.css 27-56, screens.css 41) move into the kit, each proved by a showcase measurement
  (`showcase/cases.spec.ts`):
  1. **The header's fold is right and nothing changes.** Cases' bar (back link, brand, six links, a
     member with three steps) folds at 1280 and 1536 px and unfolds from about 1700 px; opened by
     force it needs two rows at 1280 and 1536 px and one at 1920 px, so the kit never folds a bar
     that fits. Cases' brand rule changes no box there.
  2. **The folded brand keeps its longest word** (`min-width: min-content`, basis still 0): it no
     longer runs under the Menu button at 200 % font; the controls take a row of their own below
     it when they do not share one. Cases' `flex: 1 1 auto` is not taken: it put the toggle on a
     third row at 360 and 375 px at the default font. The back link's words may wrap on a phone:
     kept on one line they were 288 px wide at 200 % and pushed the whole header past a 360 px
     window.
  3. **The folded account chip** (24-character name, rank, three steps) was measured at 320 to
     390 px at 100 % and 200 %: it already wraps inside the menu panel (v0.19.1); the only fault
     at 200 % was the back link above, now fixed.
  4. **The game bar's facts wrap instead of ending in "…"** on a phone, never narrower than their
     widest word; the bar wraps its items so the buttons keep one row of their own; its inline
     padding is the gutter tokens' (the page's gutter on a desktop, 0.5rem on a phone, 0.25rem at
     400 px and under). Every game's bar changes look when it adopts.
  5. **`StartCard`'s `opensIn` is optional**: without it no countdown, as Cases needs (its shows
     have no start time); with it, as before (0 is a time).
- **K66 — The kit ships test tools in their own entry** (decided 2026-11-25 on
  [concepts/shared-client-parts.md](concepts/shared-client-parts.md) sections 1 to 3, built
  2026-11-26, v0.23.0). `@seasonal/kit/testing` is for a game's own Vitest and Playwright suites:
  sizes, the theme switch, screenshots of a look, and static guards (fixed colours, token contrast,
  text size). No other entry imports it, so it never reaches a game's bundle; it imports nothing at
  run time but Node's own modules. `@playwright/test` is an optional peer (`^1.64.1`, the oldest a
  game pins), used for types only (K37).
- **K67 — The fit probe and the sweep** (decided 2026-11-25 on section 2, built 2026-11-26, v0.23.0).
  `probe(page)` and `sweep(page, screens, { axe })` are in the testing entry: the default sizes are
  1920x1080, 1536x768, 1280x720, 390x844, 375x667, 360x780 and 320x568, root fonts 16 and 32 px, light
  and dark. A screen fails on sideways scroll, a box past the window, cut text, a control under 44 px
  (a link in running text exempt, a checkbox or radio measured by its label), or a fitted root that
  cuts a part. The game passes its own axe (`axeFinder(AxeBuilder)`, or `false` by name), so the kit
  depends on nothing new. A screen may name findings it accepts (`allow`). Bingo's text floor, card
  cells and overlap check, and Mini Games' pixel contrast, stay in the games.
- **K68 — Steps beside a name: one look in every game, the header's** (decided 2026-11-25 on
  [concepts/shared-client-parts.md](concepts/shared-client-parts.md) section 4, built 2026-11-26,
  v0.24.0). `StepBadges` (`@seasonal/kit/react`, `steps.css`) is the account chip's badges as a
  component for boards, player lists and lower thirds: the kit's `Step` shape, only an icon
  `isStepIcon` accepts, at most three, 1.25rem, named by the step. A step without a drawable icon is
  left out, as in the header, although Mini Games writes its name as text today.
- **K69 — A countdown runs on the server's clock** (decided 2026-11-25 on section 5, built
  2026-11-26, v0.24.0). `clockOffset` (main entry) measures the visitor's offset from answers that
  carry the server's time, the shortest round trip winning, and is null without a usable one;
  `useCountdown(at, offsetMs)` (React) counts the seconds to a server time and shows nothing until
  both are known, so a visitor's wrong clock is never trusted; `StartCard` takes `opensAt` (opt-in),
  `opensIn` unchanged. How a server time is asked for stays in each game (Mini Games' `time.sync`).
- **K70 — The client's API calls have one error shape** (decided 2026-11-25 on sections 6 and 7,
  built 2026-11-26, v0.24.0). The shape is Bingo Royale's and Mini Games', two of the three games:
  `ApiError(status, code, reason, body)`, with `ERROR` when the server names no code and status 0,
  `NO_ANSWER`, when there is no answer (Mini Games' hook already did that; Bingo's client let the
  fetch's own error through). Seasonal Cases' server answers a sentence in `error` instead of a code,
  so it maps at adoption; the kit does not carry its shape. `createApiClient` sends the CSRF token on
  writes and gives `onAnswer` every answer, so a game keeps its own rule for a lost session.
  `useApiGet` gives idle, loading, ready or failed with the whole error, tied to its path.
- **K71 — The backup script is split under the 300-line rule** (decided 2026-11-25, built
  2026-11-26, v0.25.0). `ops/backup.sh` is the entry (94 lines) and sources `ops/lib/backup-core.sh`
  and `ops/lib/backup-restore.sh`, which ship beside it: the same functions, commands and variables;
  the drill test passes unchanged. A game keeps calling `ops/backup.sh`.
- **K72 — The kit ships the installer's route-file step** (decided 2026-11-25 on
  [concepts/shared-server-parts.md](concepts/shared-server-parts.md) section 6, built 2026-11-26,
  v0.25.0). `ops/lib/website-route.sh` writes a game's own file into the website's routes folder
  (nginx `include …/routes/*.conf`, Caddy `import /etc/caddy/routes/*.caddy`), never a website
  file; the content is Mini Games' (from Bingo's), with the game's names and upstreams as
  `SK_ROUTE_*` variables, each checked so none can add a directive. The rest of the installer stays
  in the games.
- **K73 — The kit ships the load check's measuring helpers** (decided 2026-11-25 on section 8 of
  [concepts/shared-server-parts.md](concepts/shared-server-parts.md), "helper only", built
  2026-11-26, v0.25.0). `latencies`, `inBatches` and `watchServer` are in the testing entry:
  Bingo Royale's nearest-rank percentiles (Mini Games' rounded one rank up) and its metrics sampler
  with Mini Games' summary, the metric prefix a parameter. Scenarios, targets and sign-in stay in
  each game.
- **K74 — The kit ships a stand-in of the website for the games' browser tests** (decided
  2026-11-25 on [concepts/shared-client-parts.md](concepts/shared-client-parts.md) section 8, built
  2026-11-26, v0.26.0). `startWebsiteStandIn` in the testing entry is one local server that is the
  website and its proxy as the website's contract (master `cc743b9`) describes them: the authorize
  route, the proxy's sign-in rules (WebSockets too), the login hop, the season feed, the open-rounds
  check, step icons and the chat and call frames' messages. Contract tests judge it with the kit's
  own server and client checks. Where the website's document and code differ, the code decides (an
  open round's `kind` may be empty; the authorize route's origin rule is taken in its strict form).
  Databases, ports and nginx containers stay in the games; the account-changes feed is not in it.
- **K75 — A database URL's password goes to the clients through their environment** (decided
  2026-11-25, v0.26.0). `ops/backup.sh` takes a game's `DATABASE_URL` as `SK_BACKUP_DB_URL`, splits it
  into the address and the percent-decoded password, passes the password as `PGPASSWORD` and never on
  a command line; a `password=` in the query is refused.
- **K76 — Every Seasonal game runs in Docker on the server** (decided 2026-11-25), as the website,
  Bingo Royale and Mini Games do; Seasonal Cases moves to Docker before production. So the kit's
  backup stays as it is for the server side: the units `print-units` writes keep requiring
  `docker.service`, with no mode for a PostgreSQL installed as a system service and no extra choice of
  paths. Cases moves to Docker first, then takes the kit's backup unchanged.
- **K77 — The kit's part of the one shared call** (owner, decided 2026-11-25; built 2026-11-26 on
  branch `feat/shared-call-slot`; released in v0.37.0, K114). From the website's
  [concepts/shared-call.md](https://github.com/weudlll-cyber/seasonal-entertainment/blob/master/docs/concepts/shared-call.md)
  at `cc743b9`: a member already in the call sees in the game only a note that they are in the call
  (no picture), there is only ever one shared call, and every organiser and admin may share one.
  `SharedCallSlot` frames `/embed/call/shared` with no call number and shows only while a call is
  live; `BackToCall` links to it. The note and who may share are the website's. The website's
  contract for the shared view (GAME-INTEGRATION.md §9 at `963be59`) ends it with the reason
  `unshared` when its call stops being shared, then posts `ready` for the next one: the kit accepts
  that reason, without which the message was dropped and the slot stayed visible.
- **K78 — Base components are opt-in classes, held for the owner's look review** (2026-11-26, built,
  not merged). `components.css` draws buttons, panels, fields and chips as `sk-` classes only, so a
  game that imports it changes nothing until it uses one. Where the games differ, Mini Games' version
  is proposed (its disabled button and locked field keep their text readable). Released only after
  the owner has looked at the review page. (K77 is the shared call slot's, on its own branch.)
- **K79 — The header's fold depends only on the width and the items** (2026-11-26, Seasonal Cases'
  finding on v0.22.0). Every decision measures the unfolded layout; a folded header is measured
  again on a new window width, a change of its own size (not by the fold itself) and loaded web
  fonts. Measured first, with a long organiser header in a throwaway page (Chromium on Windows, the
  faces under a name no system has): the first decision comes after the stylesheets apply (the
  header is `display: flex`) and before the fonts do (at 673 ms, no face loaded). There the header
  needed 1228 px in the fallback font and 1230 px in Luxora, so the font swap alone does not explain
  Cases' fold at 1536 px, which was not reproduced; it stayed because only a wider window unfolded.
- **K80 — One CI run per push** (2026-11-26). CI runs on push only for `master` and on pull
  requests against `master`; a work branch has a draft PR from its first push. Mini Games
  (`branches: ['**', '!shots/**']`) and Seasonal Cases (`branches: ['**']`) ran two identical runs
  per push; the kit, the website and Bingo Royale already follow the rule.
- **K81 — In website mode a game is framed by the website only** (confirmed 2026-11-25).
  `securityHeaderSet({ mode: 'website' })` refuses `ancestors`, as before. A game that must be framed
  elsewhere uses a standalone install with its `ancestors` list.
- **K82 — How every Seasonal project runs its checks** (decided 2026-11-25). Locally before each
  push the fast tests of the changed files and, when a browser spec checks what changed, that one
  spec file in one browser; the full checks on GitHub through the draft PR; no waiting for CI between
  pieces, one look at the end and before a merge; CI cancels a replaced run of a work branch; no
  re-run on an unchanged tree.
- **K83 — The season icons ship in the kit** (decided 2026-11-25, BACKLOG 29; the socket client
  stays out, as [concepts/shared-client-parts.md](concepts/shared-client-parts.md) section 14
  recommends). The website's four optimized files, byte for byte, compared with its `master` on
  every pull request and daily, as the season colours are. They belong to the Seasonal Tokens
  project and are not under the AGPL. A stylesheet draws them, so a bundler finds the files as it
  finds the fonts.
- **K84 — The header's brand link is a 44 px target** (decided 2026-11-25, BACKLOG 30; K29). Its box
  grows, the logo and the header's height do not: measured on the kit's headers at seven widths, the
  link went from 19–38 px to 44–46 px at 100 % text (55 px and more at 200 %), with every header as
  high as before.
- **K85 — One operator contact address per server** (decided 2026-11-25). Every Seasonal installer
  takes it from `/etc/seasonal/operator.env` (`SK_OPERATOR_EMAIL`, root's, mode 0644) through the
  kit's `sk_operator_email`; an explicit `--email` still wins and fills an empty file. No address is
  in the kit, in a game's repository or in a log beyond the installer's "using <address> from <file>".
- **K86 — Every game has a one-command install and an operator guide** (decided 2026-11-26):
  `ops/install.sh` (Ubuntu 24.04, Docker, standalone or inside the website, re-runnable, ending in a
  check through `/readyz`, using the kit's ops parts) and `docs/operator-guide.md` for an owner who
  is not technical, with fixed sections. Held by review and by the rehearsal before production
  ([HANDBOOK.md](HANDBOOK.md)).
- **K87 — One admin command's verbs in every game** (2026-11-26). `ops/lib/admin.sh`, from Bingo
  Royale's `sbr`, with update, confirm and rollback, and an uninstall of exactly one environment
  that asks for its name. The backups stay unless `--purge-backups` is given, because a backup cannot
  be made again; an unknown option of uninstall stops it.
- **K88 — A standalone install secures its host** (2026-11-26). The kit's `sk_host_baseline` turns
  on the firewall (SSH's real ports first, then 80 and 443), automatic security updates and a
  fail2ban SSH jail, only adding. It never changes the SSH configuration, only reports it, because a
  wrong change locks the owner out. In website mode it does nothing: the website's installer owns
  the host.
- **K89 — Every game's containers are hardened alike** (2026-11-26). App and database run with a
  read-only root, `no-new-privileges` and all capabilities dropped; the database adds back only
  CHOWN, DAC_OVERRIDE, SETGID and SETUID, measured on `postgres:17-alpine`. A game's own test holds
  its Compose file to it with `findWeakContainers`; the kit adds no CI guard.
- **K90 — The running game connects as a role that only reads and writes rows** (2026-11-26). An
  owner role migrates and then grants the app role (`grantAppRole`), with tables a game names as
  append-only or read-only; the kit's SQL, from Bingo Royale's, sets both roles up and takes the
  passwords on standard input only.
- **K91 — A restore refuses before it replaces** (2026-11-26). Everything that can refuse a restore
  is decided before the app is stopped. The kit's restore reads only the kit's backups; an older
  backup needs the game's documented rewrite and ages out (decided 2026-11-25).
- **K92 — The failure brake counts attempts under way** (2026-11-26). `reserve` gives an attempt
  one of the key's `limit` places until it is ended, so parallel guesses stay within the limit, and
  the brake's rule may be a function read at each check (from Bingo Royale's `loginBrake`).
  `braked` and `failed` stay for a route that cannot be tried in parallel.
- **K93 — `ResultFrame` has a dense variant** (decided 2026-11-26, reported by Bingo Royale's
  planning). One card with small padding, the headline on one row with its lines. It replaces K47
  ("no merged single-card option"); the frame without `dense` is unchanged but for the headline's
  line height.
- **K94 — The step badges give way before the header folds** (decided 2026-11-26, reported by Bingo
  Royale's planning). Only the highest badge, then none in the bar, then the fold. "Highest" is the
  first of the member's steps as the website sends them (Holder before Farmer before Investor);
  the steps are one per ladder and carry no rank across ladders.
- **K95 — The base components are released as proposed** (decided 2026-11-26, after the owner's
  look at the review page; ends K78's hold). Buttons, fields, panels, chips, the disabled button
  and the locked field as the page's "Kit (proposed)" column.
- **K96 — Three header looks for every game** (decided 2026-11-26, Bingo Royale's wishes). The
  account chip is filled with small bold text; the back link's row on a phone is only as high as
  its words allow while its tap area stays 44 px (as K84, no breach of K29); signed out, "Sign
  in" is the header's one primary button. They are the kit's look, not options.
- **K97 — The owner role may create temporary tables** (2026-11-26). A migration may move rows
  through one; `PUBLIC` and the app role still get no `TEMPORARY`.
- **K98 — The admin restore takes the secrets folder from the game's settings** (2026-11-26):
  `SK_ADMIN_SECRETS_DIR`. A differing secret still needs `--force-env` (K91).
- **K99 — `SeasonIcon` takes any CSS length and has a one-colour form** (2026-11-26).
- **K100 — A refused call may be sent once more** (2026-11-26): `createApiClient`'s `retry`,
  never twice and never without an answer.
- **K101 — Plain http with a path only on a development host** (2026-11-26): `localhost`,
  `127.0.0.1`, `[::1]`, `*.localhost`, `*.test`; every other frame source with a path is https.
- **K102 — The contrast guard works out tokens** (2026-11-26): `var()` and `color-mix()` in srgb;
  what it cannot work out is a finding, and a pair naming a missing token still throws.
- **K103 — The stand-in website refuses the proxy's secret** (2026-11-26): its `authorize` answers
  500 to a request carrying it, as a game's own stub did; the proxy half still clears it.
- **K104 — Games load-test with the kit's helpers** (decided 2026-11-26, item i). `latencies`,
  `inBatches` and `watchServer` (K73); the kit builds nothing further.
- **K105 — The outage e-mail for games is the website's job** (decided 2026-11-26, item f). No kit
  part.
- **K106 — Full browser suites run nightly** (decided 2026-11-26, item k): on a schedule and on
  demand, not on every pull request, which runs the unit tests, the static checks and the browser
  specs of what it changed. The kit's own showcase stays a required check of its pull requests
  (K19) until a decision says otherwise.
- **K107 — A privacy data list is required for every game before production** (decided
  2026-11-26, item j). `docs/PRIVACY-DATA.md` in each game, from the kit's template, answered for
  every piece of personal data; the game's test holds it with `findPrivacyGaps`.
- **K108 — Security scans for every project, reporting first** (decided 2026-11-26, item h). The
  website included. The kit's reusable workflow runs them and does not block; blocking is one
  input, turned on by a later decision.
- **K109 — Signed release images before the first game goes to production** (decided 2026-11-26,
  item g). The server pulls and verifies instead of building. Signing is keyless (GitHub's
  identity, no keys). Public or private images are decided later: it is the registry package's one
  setting.
- **K110 — One working rule for checks; big moves check once** (decided 2026-11-27). For a kit
  adoption, a migration or a task of many known changes: build all of it first, with only quick
  checks between; then one round of the real checks, each once, and after a fix only what the fix
  can have changed. One sweep, no walks between pieces, line counts once, one written report, a
  rehearsal only of the paths that changed. Small tasks keep K82. The rule and its reason are in
  [HANDBOOK.md](HANDBOOK.md#how-we-check); a game takes it into its `CLAUDE.md` with its next kit
  move.
- **K111 — "Signed in as" shows from 1600 px up** (decided 2026-11-26). Below, it is read out and
  not shown; the name stays. At 1536 px a website organiser's header then stays one row.
- **K112 — A name in a dense list may be a 24 px target** (decided 2026-11-27, Bingo Royale's
  report). In a ranked or result list with one row per player or entry, a linked name is 24 px high
  with space to its neighbours (WCAG 2.2 AA target size): `.sk-dense-list`, the only place the
  probe passes it. Everywhere else a target stays 44 px (K29).
- **K113 — Images, blocking scans and the kit's browser specs** (decided 2026-11-27). A release
  image is public when its project's repository is public, private otherwise (ends K109's open
  point). The scan reports only for now; before a game's first production it blocks on high and
  critical findings, never on lower ones. The kit's own browser specs keep running on every pull
  request (ends K106's open point).
- **K114 — The shared call's slot is released, in the dock** (2026-11-27). The website merged its
  part on 2026-11-27 (`f8f2cdf`). A `DockedScreen` or `ChatDock` given `onSharedCall` holds the
  shared view where a linked call's view sits (GAME-INTEGRATION.md §9, "the same slot"), because
  every game uses the docked screen. The slot shows only while the shared call is live (K77), also
  where the website's `ready` says `scheduled`. Standalone, a game passes nothing.
- **K115 — The sweep sets a screen up; no limit is loosened for it** (decided 2026-11-27, Mini
  Games' report). A screen's `setup` runs once before it is opened, for a fresh sign-in where the
  sweep's looks would pass a server's request limit. The server's limit stays as in production.
- **K116 — An owner's floor of visible items is declared to the sweep** (decided 2026-11-27).
  A screen names a selector, the least number wholly in sight and the decision's number; the sweep
  reports a look that shows fewer. At 16 px unless the floor names other fonts. A floor that no
  look would check stops the sweep.
- **K117 — A button in a dense list may be 24 px high, like a link** (decided 2026-11-27, from
  Bingo Royale's report). Inside `.sk-dense-list` only, with the same room to its neighbours;
  outside a dense list a target stays 44 px (K29).
- **K118 — An intended overlap is declared with its decision** (decided 2026-11-27, Mini Games'
  report). Like a floor of visible items (K116): the screen names the control, what it lies over
  and the owner's decision, with its number; without a number the sweep refuses it.
- **K119 — A restore stays strict** (decided 2026-11-27). Keys that differ from the backup's stop
  it unless `--force-env`, on a new server too, where forcing is the expected step after checking
  the backup.
- **K120 — Four choices of v0.39.0 are kept** (decided 2026-11-27): the image's commit is compared
  only where `SK_IMAGE_COMMIT` is set; the sweep adds only axe's two landmark rules; the stylesheet
  does not resize buttons in dense lists; the tags are listed in [TAGS.md](TAGS.md).
- **K121 — One throw-away test image to prove the commit check** (decided 2026-11-27, allowed
  once): a `sk-test-image-*` tag and its image, both deleted after the run.
- **K122 — Intended motion is declared with its decision** (decided 2026-11-27, Mini Games'
  report). A part that keeps moving on purpose is named to the sweep, `settle` or `setTheme` by
  selector with the owner's decision number, as floors (K116) and overlaps (K118) are; only its
  motion is excused.
- **K123 — A covered row is not a visible one** (decided 2026-11-27, Bingo Royale's report). An
  item counts towards a floor (K116) only where nothing is painted over it, a scrolling box's
  sticky sign included.
- **K135 — The call view is kept, and the kit owns one "More below" sign** (decided 2026-11-27
  for the call view, 2026-12-01 for the sign; both for every game, in v0.47.0). The listener
  losing the sound on a theme or phone-breakpoint change is fixed before any game shows the shared
  call: one frame, a theme sent as a message, the slot moved by style. The kit owns one shared
  "More below" sign for scrolling boxes, which the probe and the floors know; Bingo's
  (`apps/web/src/scrollHint.css`, `ScrollBox`, `useScrollHint`; its owner decision of 2026-11-24: it
  covers no text or mark and takes no room) is the reference.
- **K134 — The local preview signs in several test members** (decided 2026-12-01, the owner's
  task of v0.46.0, from Cases and Mini Games, whose games need a host and a player, or two
  players). `sk-preview` signs in a list of members, default a host and a player; a switch in the
  preview's own frame, outside the game's, changes the member the game sees without a restart; each
  browser window keeps its own member. A game that has not started shows a wait page instead of a
  bare 502; the stand-in serves an empty, valid account-changes feed. In
  [OPERATIONS.md](OPERATIONS.md#the-local-website-mode-preview-since-v0400-k124).
- **K133 — Backups on the owner's PC follow one standard** (decided 2026-12-01, for every game and
  the website). One folder `C:\Users\<owner>\SeasonalBackups\` with one subfolder per product
  (`website\`, `bingo\`, later `mini-games\`, `cases\`, `party\`; a staging environment
  `<name>-staging\`). Each pull keeps the 30 newest backups of its product and deletes only older
  ones on the PC, never on the server; writes its own `download.log`; lets a download arrive under
  a temporary name and renames it only when complete; sweeps leftovers; exits 0 when every file
  was fetched and 1 when any failed. Each product has its own daily Windows scheduled task,
  staggered ("Seasonal backups" for the website 09:00, "Bingo backups" 09:05, the next game 09:10
  and so on) with `StartWhenAvailable`. The scripts live in
  `C:\Users\<owner>\SeasonalBackupTools\`. The website pulls with its own read-only user, a game
  with its backup user (Bingo: `backup-pull` in the group `sbr-backup`), through an SSH host alias
  where the owner's key is not the default one (`-Server backup-pull@<alias>`). Added the same
  day: CC sets up and changes the owner's PC backup tasks and folders (the scheduled tasks,
  `SeasonalBackups\` and `SeasonalBackupTools\`); the owner never types such changes. The
  guides still carry the full copyable commands, so the same setup can be repeated on a new PC. In
  [OPERATIONS.md](OPERATIONS.md#backups-on-the-owners-pc-since-v0450-k133). The kit ships the
  script (`ops/pull-backups.ps1`, v0.45.0).
- **K132 — A local audit before the first push** (decided 2026-12-01, for every game and the
  website; Seasonal Mini Games decided it for itself the same day). Before a task's first push, and
  after every red security job, the package manager's audit for high and critical advisories runs
  over all dependencies, development ones included, and what it reports is fixed in the same push.
  It is not a hook; gitleaks, the licence check and the image scan stay on GitHub. In
  [HANDBOOK.md](HANDBOOK.md#every-task).
- **K131 — A compact header brand on very narrow windows** (decided 2026-12-01, for every game).
  On very narrow windows (below 360 px) the header brand shows the emblem and the game's name in at
  most two lines, the name one size step smaller; never under the text floor, never cut.
- **K129 — One edge per layout switch, on the tighter side** (decided 2026-11-30, for every game;
  amends K128). A game's `edges` have one size just below each width or height where its layout
  switches, not the two either side: above the switch the layout has the room it asks for. Mini
  Games measured the cost: 9 switches, 17 extra sizes before, 9 after.
- **K130 — The one sweep runs in a workflow of its own** (decided 2026-11-30; Mini Games' decision
  of that day, now for every game). Started by hand on a branch at the end of a big move and
  nightly on `master`, never in a push's or a pull request's run. Every game copies
  [templates/sweep.yml](templates/sweep.yml). The kit's own browser specs stay on every pull request
  (K113).
- **K128 — The sweep's sizes are windows, and 1024x600 is the tightest desktop corner** (decided
  2026-11-28, for every game, no game-specific exceptions). `SWEEP_SIZES` is 1920x950, 1280x720,
  1024x600, 390x844 and 320x568. The default walk looks at the layout in light and, for contrast,
  in dark once at 1280x720 and 390x844 with the 16 px font; the walk through every theme stays an
  option.
- **K127 — Screens meant to fit do not scroll at any desktop size** (decided 2026-11-28, for every
  game, no game-specific exceptions). In
  [HANDBOOK.md](HANDBOOK.md#a-screen-meant-to-fit-k127).
- **K126 — The docked chat strip of a low window is 100 px** (decided 2026-11-28, for every game,
  no game-specific exceptions). Under 760 px window height the strip may go down to 100 px (150 px
  before). It stays visible, never folded; the field keeps its target size, and the field and the
  last two or three messages show whole at both fonts. The shared-call slot has the same height.
  A change to [css/dock.css](../css/dock.css), [css/call.css](../css/call.css) and `CALL_SLOT`.
- **K125 — Four rules on where a check looks and writes** (decided 2026-11-27). Server-only
  changes go with the game's way to the server and are rehearsed there; tests never write the
  owner's development database; journeys use fixed seeds and handle every outcome; website-mode
  parts are looked at in the local preview before a merge. In
  [HANDBOOK.md](HANDBOOK.md#where-a-check-may-look-and-write-k125).
- **K124 — A local website-mode preview** (decided 2026-11-27). The kit builds one command,
  `sk-preview`, that puts its stand-in website before a game's dev server with one test member, so
  the owner can look at website-mode parts before a merge.

- **K136 — A fitted screen's text uses the kit's scaled text tokens** (decided 2026-12-02, for every game, in v0.49.0; Seasonal Cases SC-N17). On a fitted screen text is set in `--sk-fit-font-size-small`, `-body`, `-lead` or `-title` ([css/fit.css](../css/fit.css)): the four text tokens times the screen's scale `--fit`, never under the text floor (the title: the display floor). The probe's `textSizes` rule accepts them inside a fitted root for every game, so no game keeps a list of its scaled text sizes. `intendedTextSizes` stays only for text whose size follows its component by an owner decision (Bingo's ball number, K18).

- **K137 — The result is one column where the wide layout has no room for the reveal** (decided 2026-12-03, for every game, in v0.49.2; found at 1024 px with a 32 px root font, where the placings column asks for 20 rem and the reveal column got 0 px). Where the result is narrower than 42 rem (the width the head already names, v0.49.1) on a desktop window, head, reveal and placings stand in one column, in that order; at 16 px on the wide sizes the layout stays as it was. The result is a screen meant to fit (K127): no page scroll at any desktop size; in one column the reveal and the placings share the height and each scrolls inside its own box with its floor (the reveal's tab stop since v0.48.1, the placings' since v0.49.2). [css/frames.css](../css/frames.css).

- **K138 — A result shows at least its first three placings wholly, without scrolling** (decided 2026-12-03, for every game, in v0.49.3; found by Seasonal Mini Games on v0.49.2: with the docked chat at 1024x600 and a 16 px root font only the placings header showed). At every sweep size, with and without the docked chat, at 16 px and 32 px root font. A game may ask for more in its own sweep floors, never fewer. The frame gives the placings a floor of a header and three rows and lets the reveal give up height first, down to its 4 rem; where head, that floor and three rows still do not fit a size, the rows are kept and the result scrolls at that size only (320x568 at 32 px and the docked 1024x600 at 32 px, v0.49.3). Amended 2026-12-03 (v0.50.1): the first 3 placings are always wholly in view, measured by their real height, however many lines a row has, with and without the docked chat, at every size and root font; where head, the reveal's 4 rem floor and those three real rows do not fit the screen (or the docked part above the chat) the result as a whole scrolls (in the docked screen, its scroller) so the three rows stay whole, and that scroll is accepted exactly then and nowhere else; no per-game or per-size exception lists. Amended 2026-12-04 (v0.52.1): the first part follows the box it actually scrolls in, at any depth and with any landmark of the game's between (a game's lower box under its bar and above the docked chat; its own `<main>` around the frame), not the window's height less a fixed allowance; the floors above stay. Amended 2026-12-04 (v0.52.1): K138 covers a panel result too (owner decision 2026-12-03 is "every game"): a panel keeps its content's height, so the floor there means the panel shows at least its first three placings wholly before it scrolls, at every size and font, and the sweep checks it; a game floor above 3 (Bingo: 7) stays valid. [css/frames.css](../css/frames.css), [HANDBOOK.md](HANDBOOK.md#a-screen-meant-to-fit-k127).

- **K139 — Test rounds, in every game** (decided 2026-12-03, for every game, in v0.50.0). A host or an admin can start a round marked as a test round, also while the game is public and real rounds run; the marking is chosen at start (default off) and never changes. Testers are granted per game by a website admin (like "May host"); only testers, hosts and admins see and join a test round, and for everyone else it does not exist. Every screen of a test round shows a "TEST" badge. A test round never counts: no leaderboard, no stats, no member-profile result, never in the public open-rounds feed. An admin can delete one test round or all test rounds of a game, and never a round that is not a test round. While the game's card on the website is "Coming soon" the game admits only testers, hosts and admins; everyone else sees a notice. The website tells the game with two headers, `x-acting-user-can-test` and `x-game-testers-only` (a missing header is false). The kit's part: [src/server/identity.ts](../src/server/identity.ts), the stand-in and the preview, `TestBadge`, `TestersOnlyNotice` and `TestRoundSwitch`; the games' part is in [HANDBOOK.md](HANDBOOK.md#test-rounds-k139).

- **K140 — Before/after images on every kit adoption, deleted after the merge** (decided 2026-12-03, for every game, in v0.51.0). Every adoption of a new kit version in a game produces before/after images of that game's screens, old kit against new; the owner gets only the screens that changed visibly, side by side; this happens before the game's release goes to the server. The images exist only until the adoption is merged; after the merge they are deleted completely (`sk-compare --clean <game>`), and an adoption is not done until its report says "comparison folder deleted" or what is left. The sweep checks that things fit; this shows what changed. They are outside every repository, never committed or uploaded, at most one comparison per game. Amended 2026-12-04 (v0.52.1): the pictures show the kit's effect, not random data: time is fixed at a documented instant, an element marked data-sk-volatile is masked, a game's capture test uses fixed data (a data-only difference is a game finding), the index lists the changed-area size, and on a first adoption --capture copies the capture test into the base, which takes captureScreens from the new kit (limit: the base must still build and serve the same screens). [HANDBOOK.md](HANDBOOK.md#beforeafter-images-of-a-kit-adoption-k140), [src/testing/compareCommand.ts](../src/testing/compareCommand.ts).

- **K141 — A scrollbar inside a kit scroll box shows only when it is needed** (decided 2026-12-05, for every game, in v0.53.0; a wish of Seasonal Bingo Royale). A scrollbar inside a kit scroll box is hidden until the pointer is over the box, the box has keyboard focus (`:focus-within`) or it is being scrolled; then it shows, thin. The kit scroll boxes are `.sk-scroll-box` (`ScrollBox`) and the result's reveal and placings boxes (`.sk-result-reveal`, `.sk-result-places`, CSS boxes of `ResultFrame`, not ScrollBoxes). On a touch device (no hover, a coarse pointer) nothing changes. "More below" (K135) stays the sign that a box goes on, and keyboard scrolling of a focused box is unchanged. The thumb is the muted text colour on the second surface, 3:1 or more in both themes (checked); nothing moves, so reduced motion needs no rule. [css/scrollbars.css](../css/scrollbars.css), [HANDBOOK.md](HANDBOOK.md#a-screen-meant-to-fit-k127).

- **K142 — A game may set the height of the docked chat strip in a short desktop window** (decided 2026-12-06, for every game, in v0.54.0; Seasonal Bingo Royale wants 150). In a desktop window under 760 px high the strip is 100 px (K126); a game may set its own height with the token `--sk-dock-low-height`, in px, from 100 to 190. A value outside is kept inside, unset is 100, today. The call slot is as high as the strip; the sweep and the result floor (K138) use the real height, so the first three places stay whole at any allowed height. [HANDBOOK.md](HANDBOOK.md#the-kit-parts-every-game-uses), [css/dock.css](../css/dock.css), [src/dockStrip.ts](../src/dockStrip.ts).

- **K143 — "More below" is a soft fade, not a band** (decided 2026-12-06, for every game, in v0.54.0; Seasonal Bingo Royale: the band cut list rows). The sign K135 gives a scrolling box is a fade at the bottom edge with the words "↓ More below" in it: clear at the top, the page's colour from 45 % down, no band and no border. A box on a surface or a card sets `--sk-scroll-fade` to that colour. The words are 4.5:1 or more on the page, the surface and the card in both themes (checked). Trigger, screen-reader note and probe handling are as in K135. [css/scroll-box.css](../css/scroll-box.css), [HANDBOOK.md](HANDBOOK.md#the-kit-parts-every-game-uses).

- **K144 — The result frame has a frameless variant** (decided 2026-12-06, for every game, in v0.54.0; a wish of Seasonal Bingo Royale). `ResultFrame` takes `frameless`: the first part, the middle card, "more" and the dense variant's one card lose border, ground and radius, and the parts their side padding. Heights, the first-rows floor (K138) and the box measure (`useResultBox`) are as with the frame. The kit has no frameless `.sk-panel`; that is not built in v0.54.0. [css/frames-frameless.css](../css/frames-frameless.css), [HANDBOOK.md](HANDBOOK.md#the-kit-parts-every-game-uses).

- **K145 — The sweep may run in parts** (decided 2026-12-06 on a request of Seasonal Cases, for every game, in v0.54.0; the full checks stay on GitHub, owner rule of 2026-11-23). `SK_SWEEP_SHARD=i/n` (or the sweep's option `shard`) walks every n-th screen of the walk, so every screen, and every combination of it, is in exactly one part; screens that share one setup stay in one part. Unset, the sweep is one part, as today. The kit advises three parts and says plainly that parts make the sweep faster, not cheaper in GitHub minutes: each part starts its own stack. The job shape is a matrix of parts and one summary job that merges their reports, in `docs/templates/sweep.yml`. Several pages inside one part are not built. Amended 2026-12-07 (v0.56.0, Seasonal Cases' findings SC-N35): the screens are counted over every `sweep` call of the process, so a spec that calls `sweep` once per screen is parted too, and a call with nothing in its part walks nothing; each part names its blob report on its own, so the summary's merge does not collide. [HANDBOOK.md](HANDBOOK.md#the-sweep-in-parts-since-v0540-k145), [src/testing/sweepShard.ts](../src/testing/sweepShard.ts).

- **K146 — The glossy ball is a kit part, opt-in** (decided 2026-12-06, for every game, in v0.55.0; the shareable part of Seasonal Bingo Royale's arena look "A2", which the owner decided the kit takes as it stands at `1acb90d`, later changes of Bingo going into a later release). `css/ball.css` and `<Ball>`: a round shell in a season colour, the accent or a colour the game gives, with a specular highlight at the upper left, edges darker than the colour and a soft drop shadow. Two faces: a white centre disc with the label (the default), or the label on the colour. The label is the kit's dark `--sk-color-on-season`, 4.5:1 or more on all four seasons and the accent in both themes (checked). Sizes are tokens: large about 100 px, medium 52 px, small 36 px (24 px on a phone, under 600 px wide), each times `--fit` where the kit's fit applies. The ball has no motion of its own (Bingo's draw, drop and rain stay Bingo's); the game passes its accessible name. Nothing changes for a game that does not import the file. Bingo's `--tone` is `--sk-ball-tone`, its `.last-ball`, `.ball` and card-cell classes stay its own. [HANDBOOK.md](HANDBOOK.md#the-frameless-look-since-v0550-k146-to-k149), [css/ball.css](../css/ball.css), [src/react/Ball.tsx](../src/react/Ball.tsx).

- **K147 — The small uppercase caption is a kit class** (decided 2026-12-06, for every game, in v0.55.0). `.sk-caption` in `css/plain.css`: the heading of a part of a frameless screen, small (never under the text floor, the fit's small size where there is one), bold, uppercase, letter-spaced 0.1 em, in the muted text colour (4.5:1 or more on the page and the surface in both themes, checked). Tokens: `--sk-caption-size`, `-letter-spacing`, `-color`, `-space-above` (1 rem), `-space-below` (0.5 rem). It is a class, not a component: the game chooses the heading level. Bingo's other type scale (title, section, body sizes) stays Bingo's. [css/plain.css](../css/plain.css).

- **K148 — The plain frameless list is a kit class** (decided 2026-12-06, for every game, in v0.55.0). `.sk-plain-list` in `css/plain.css`: no panel and no box per row, a thin divider above every row after the first, rows as a flex line (name and value). The row pitch is a token: normal rows 2.25 rem high, 4 px apart (`--sk-list-row-height`, `--sk-list-row-gap`); with `--dense`, Bingo's dense rule, rows 24 px high and 2 px apart (`--sk-list-row-height-dense`, `-gap-dense`; the 24 px of K112). A name is never broken inside a word (no hyphen, no ellipsis, no break anywhere): it moves to the next line as a whole; a word wider than the row is the game's to shorten. The list lies in a `ScrollBox` as it is, with the fade of K143. Bingo's medals, "moved up" mark and rank colours stay Bingo's. [css/plain.css](../css/plain.css).

- **K149 — `.sk-panel--bare` is the frameless panel** (decided 2026-12-06, for every game, in v0.55.0). A class beside `--inset`, after it, in `css/components.css`: a layout box only, no border, no ground, no radius, no shadow, and no padding at the sides (the padding above and below stays); it matches Bingo's `frameless.css` for `.sk-panel` and takes off exactly what `ResultFrame frameless` (K144) takes off, so the two look the same (checked in a test). A game that does not use the class sees no change in `.sk-panel`. [css/components.css](../css/components.css).

- **K150 — Check tiers: what runs locally, per pull request, nightly and before production** (owner decisions of 2026-11-23, 2026-11-26 and 2026-12-06, written as the one rule for every Seasonal project in v0.56.0; the website follows the same since 2026-12-06). Locally: lint and format of the touched files, typecheck, the fast tests of the touched packages, a browser spec only when the change touches what it checks, the dependency audit before a task's first push and after a red security job; never a full local run unless a red GitHub run's log cannot explain it. Per pull request on GitHub: the full verify, the browser specs of what changed, the image build and scan only when a Dockerfile, a compose file or a lockfile changed; a docs-only change (root Markdown, `docs/**`, `reports/**`, `.github/**/*.md`, never Markdown the app or a test reads) runs only a docs job with the format check and gitleaks; the change detection fails closed; CodeQL as before. Nightly: the whole browser suite, the image build and scan, knip and the later tools. Before a production release: everything, the sweep, the before/after images and ZAP. Sabotage proofs only for tests that guard sign-in and sessions, 2FA and recovery, roles and rights, encryption, CSRF/Origin/proxy trust, deletion and personal data; nightly mutation testing is to cover the rest. Reports are short: commits, CI run and result, what was checked locally, open questions; a line table only for files that grew by more than 30 lines or crossed 300. [HANDBOOK.md](HANDBOOK.md#check-tiers-since-v0560-k150), [.github/workflows/changes.yml](../.github/workflows/changes.yml).

- **K151 — knip runs nightly and before production, never per change** (decided 2026-12-06, for every Seasonal project, in v0.56.0). knip finds unused files, exports and dependencies. It runs on a schedule and by hand, and before a production release, and only reports: it is never a check of a pull request and never fails a run on its findings. A finding is fixed in a change of its own, or the project's `knip.json` learns why it is none. The kit gives a base config (`docs/templates/knip.json`: load tests, dev stubs, scripts and tools, e2e configs with their setup and teardown, lefthook, the pino-pretty transport) and the workflow (`docs/templates/knip.yml`), and runs both itself. [HANDBOOK.md](HANDBOOK.md#check-tiers-since-v0560-k150), [knip.json](../knip.json).

- **K152 — Lists in prose keep visible markers** (decided 2026-12-06 after a missing bullet on the website's bot pages, for every game, in v0.56.0). An ordinary `ul` or `ol` in text (no class, no role, outside a `nav`) shows disc (circle one level in) or decimal markers in both themes, in the text's colour, with room for them, also under a game's reset of the bare list elements. A list with a class is a component and keeps its own look; `.sk-plain-list` (K148) has no markers. [css/plain.css](../css/plain.css), [HANDBOOK.md](HANDBOOK.md#the-frameless-look-since-v0550-k146-to-k149).

- **K153 — The player figure: a small person drawn by the kit, built for animation later** (owner decisions of 2026-12-07, for the website profile and every game). A figure is a small drawn person, never an uploaded picture: everything is drawn by code as SVG, no image files. Its parts: body shape (slim, broad); the bottom, chosen directly (long or short trousers, short or long skirt, dungarees) and its colour, so no gender is ever asked or stored; the top's pattern (plain, horizontal or vertical stripes, checks, dots) with both its colours; arms as sleeves in the top's colour and pattern with a hand in the skin colour; head (round, oval); expression (smile, laugh, wink, cool) whose lines contrast on every skin tone; eight skin tones from very light through golden and olive to very dark (the owner's values; "olive" made a real olive, `#b09a62`, after the owner's look the same day); hair (ten styles) in eleven colours; beard (five, in the hair colour); glasses (four); headwear (cap, beanie, hat, headscarf, turban) in a clothing colour, a headscarf or turban covering the hair as it really does; a wheelchair, drawn in a side view so it never reads as a bicycle (the figure sits, thighs forward and shins down to the footrest, one large rear wheel with its push rim, a small front caster; the bottom still shown); one of 23 held items, held in a raised arm (none: both arms hang alike); 16 clothing colours shared by top, bottom and headwear; dark shoes. Every part has a stable numeric id and an English name; ids are **append-only**: never renumbered or reused, so a stored figure stays valid. A figure travels as a short versioned code (only `[0-9a-z]`, fixed length per version, the first character the version; version 1 is 19 characters), safe in a header and a URL; `parseFigure` is strict and never throws. `randomFigure(seed)` is deterministic: games and the website pass the website user id. After the owner's look (same day) it is calm and frozen: it draws with weights (a wheelchair about 1 in 20, headwear about 1 in 5, glasses and a beard about 1 in 4 each; no item, so both arms down, half of the time, the 23 items sharing the other half; every other family equal) from a frozen table of its own (explicit ids and weights, version 1), never from a family's length, so a part added later is choosable but never drawn at random and no member's random figure ever changes (fixed seeds are pinned to fixed codes in the tests). A chosen figure may still hold any part. `figureSvg` builds the drawing only from the kit's tables and numbers, never from input text. The website sends the code to a game in `X-Acting-User-Figure` at sign-in (its own later task); absent or invalid is no figure, and the game draws `randomFigure(user id)`. **Built for animation later** (no motion is built now): each moving part is its own SVG group with a stable name and its pivot at the joint (head at the neck, each arm with hand and held item at the shoulder, each leg at the hip, the face expression, the wheelchair and the seated legs), transforms are applied per group around its pivot, so a later task only moves groups; the React `Figure` takes an `expression` override for a moment and a `pose` limited to `'default'`, so later poses need no API change; any later motion respects `prefers-reduced-motion` (the figure then stands still). [HANDBOOK.md](HANDBOOK.md#the-player-figure-k153), [src/figureCatalogue.ts](../src/figureCatalogue.ts), [src/figureSvg.ts](../src/figureSvg.ts).

- **K154 — One source for the identity headers the route copies and clears** (decided 2026-12-08 after Bingo, Seasonal Cases SC-N41 and Mini Games found that a browser could send `X-Acting-User-Can-Test` past the route; a security fix, in v0.57.1). The website route's header list (`SK_WEBSITE_HEADERS`, `ops/lib/website-route.sh`) is exactly the header names `identityFrom` reads (`IDENTITY_HEADERS`, `src/server/identity.ts`), compared without case by `tests/route-headers.test.ts`: a header added to one and not the other fails the tests. Every one is copied from the website's authorize answer on the sign-in route and cleared from the browser's request on every path. A game's own `SK_ROUTE_IDENTITY_HEADERS` may add headers but never leave one of those out: the route refuses it, naming the missing ones, and writes no file. The route test forges all of them from a list of its own (not the route's), so a header the route leaves out turns it red. [ops/lib/website-route.sh](../ops/lib/website-route.sh), [ADOPTION.md](ADOPTION.md#the-identity-headers-in-the-route-every-game-since-v0571).

- **K155 — No game-own rule for a window size or text size** (owner decision of 2026-12-08, for every game; docs only). A game scales with the window and the root font through the kit's fit, tokens and frames; it writes no media query, container query, window measure, breakpoint or fixed px of its own for a width, height or text size. What holds are the kit's shared switch points, the same for every game: the phone layout under 900 px wide or in portrait (`css/shell.css:88`, `css/bar.css:125` and `:228`, `src/react/dockSight.ts:47`) and its steps at 640 px (`css/shell.css:69`, `css/header.css:58` and `:233`), 600 px (`css/ball.css:33`), 400 px (`css/bar.css:155`) and 360 px (`css/header.css:93`); the low strip under 760 px high (`css/dock.css:88`, `css/call.css:31` and `:46`) and the phone's open chat under 640 px high (`css/dock.css:237`); "Signed in as" from 1600 px (`css/header-account.css:77`); the result's two columns from 900 px (`css/frames.css:169`) and the frames' own container steps in rem (`css/frames.css:129`, `:230`, `:245`, `:276`). A game has two choices: `foldBelow` (K40) and `--sk-dock-low-height`, any value from 100 to 190 px (K142). A new shared switch point is an owner decision made in the kit, never a rule in a game. The sweep's `edges` (K129) therefore name only the kit's switch points. [HANDBOOK.md](HANDBOOK.md#a-screen-meant-to-fit-k127).

- **K156 — Every repository keeps `docs/HOW-TO-CHECK.md`** (owner decision of 2026-12-09, for every Seasonal game and the kit; docs only). A run spent much of its time working out again how to run its checks (preview, sign-in as host or player, test rounds, one spec, the sweep, `sk-compare`, screenshots, waiting for CI) and met doc references to files that did not exist. The sheet holds the exact, copyable command for every check and helper the repository uses, one per line, no chaining, each with when to use it, what it touches (database, port), its rough duration, where its output goes and how to read a failure. A session reads it before the first check of every task; whenever a check had to be searched, guessed or retried, the way that worked is written into it in the same commit; a run that searches for something the sheet already answers shows a defect of the sheet, and the sheet is fixed. Every doc reference in `CLAUDE.md` points to a file that exists, and `CLAUDE.md` links the sheet. The games build their sheets from the owner's note of 2026-12-09; the kit keeps its own. [HANDBOOK.md](HANDBOOK.md#the-check-sheet-k156), [HOW-TO-CHECK.md](HOW-TO-CHECK.md), [ADOPTION.md](ADOPTION.md#the-check-sheet-every-game-k156).

- **K157 — sk-compare refuses an empty capture and deletes only what it made** (owner release of 2026-12-09, in v0.58.0, on Seasonal Cases SC-N42 and SC-N43). A `--run` that names no spec file (`*.spec.*` or `*.test.*`, itself or in its package script's body) and comes without `--capture` copies nothing into the base, whose run then walks a whole project and ends with no captures: it is refused before anything is cloned, with both ways out in the message. The comparison folder: `freshFolder` and a failed run delete only the game's version folders that carry the marker file `.sk-compare` (version and date, one line), so at most one comparison per game still holds (K140) and a game's own files there are never lost; the game folder and the root go only when empty; `--clean`, being explicit, deletes the whole game folder. `--root <folder>` and `SK_COMPARE_ROOT` (the option wins) name another root. [HANDBOOK.md](HANDBOOK.md#beforeafter-images-of-a-kit-adoption-k140), [src/testing/compareFolder.ts](../src/testing/compareFolder.ts), [src/testing/compareBase.ts](../src/testing/compareBase.ts).

- **K158 — The fit grows to one ceiling, with capped text, on both axes** (owner release of 2026-12-09, in v0.58.0, on wishes of Bingo and Mini Games). `settle` finds the largest scale at which the fixed parts fit, above 1 too, up to one ceiling for every game, 1.5 (`FIT_FLOORS.ceiling`, `--sk-fit-ceiling`): a 1920x950 window is 1.32 times a 1280x720 one by height, so 1.5 leaves room for wider windows. Below 1 nothing changes (floor 0.6). Growing is the default, since every game asked for it; `grow: false` keeps the scale at 1 at most. Text on a fitted root grows with the scale, each size capped at the next larger token (small at body, body at lead, lead at title, title at the ceiling); Mini Games' own text cap is refused (K14): the kit's cap holds for all. The height and the width are measured and the tighter decides (a card wider than a phone window at a 32 px root font shrinks to it). `FIT_FLOORS` is exported from the package entry. The kit's own start card, countdown and result headline (`frames-start.css`, `frames.css`) take the same capped sizes (`--sk-fit-font-size-*`, the start title and the headline never past their own size), and the probe accepts the grown sizes (`min(token x scale, next token)`), found by the showcase on the pull request. [HANDBOOK.md](HANDBOOK.md#the-fit-grows-since-v0580-k158), [src/fit.ts](../src/fit.ts), [src/fitMeasure.ts](../src/fitMeasure.ts), [css/fit.css](../css/fit.css).

- **K159 — One property for the docked strip's height, and a Tab stop only where it scrolls** (owner release of 2026-12-09, in v0.58.0, on wishes of Bingo and Mini Games). `--sk-dock-strip-height` is read at every desktop window height (today 190 px fixed from 760 px high, 100 to 190 px below), clamped to 100 to 190 px, settable on `:root` or on any parent of the docked screen, so a game sets it per screen. `--sk-dock-low-height` (K142) keeps working below 760 px high where the new one is unset and is deprecated, to be removed in a later major version. The call slot and the result's floor keep following the real strip height. The docked main area (`.sk-docked-main`) is a Tab stop only while it scrolls (`useScrollTabStop`), as BACKLOG 34's keyboard access needs, not always. One of the two choices a game has for a size (K155). [HANDBOOK.md](HANDBOOK.md#the-docked-chat-strips-height-since-v0580-k159), [src/dockStrip.ts](../src/dockStrip.ts), [css/dock.css](../css/dock.css).

- **K160 — The chat tells the website its view** (owner decision of 2026-12-07, built in v0.58.0). The kit's chat frame (`WebsiteChatFrame`) posts the host message `{ type: 'view', view: 'strip' | 'open' }` to the website's embed (EMBED.md's postMessage API, source `seasonal-chat-host`): `strip` while the chat is the docked strip or the phone's closed bar, `open` while the full chat window or the phone's sheet is open; on connect, on every change and once after each `ready`. The website shows its pin bar only in `open` (the website's own task: the kit only sends). The stand-in website records the message for tests. [HANDBOOK.md](HANDBOOK.md#the-chat-tells-the-website-its-view-since-v0580-k160), [src/chatEmbed.ts](../src/chatEmbed.ts), [src/react/WebsiteChatFrame.tsx](../src/react/WebsiteChatFrame.tsx).

- **K161 — The stand-in website sends a player figure** (owner release of 2026-12-09, in v0.58.0). The stand-in's authorize answer carries `X-Acting-User-Figure` (K153) for every member, so a game's tests meet the figure the website sends. One fixed figure per role for the admin and the organiser, ordinary members cycling through a fixed set of four by id (the same member always the same figure); a test may give a member its own `figure`. [src/testing/standInContract.ts](../src/testing/standInContract.ts).

- **K162 — The shared call's link has its words as an option** (owner release of 2026-12-09, in v0.58.0). `BackToCall` takes `callLabel`, "Back to the call" by default, so a game words the link for its own flow. The owner chose "Join the call" for Bingo on 2026-12-08: Bingo passes it, the kit's default stays. [src/react/SharedCall.tsx](../src/react/SharedCall.tsx).

- **K163 — The probe measures in one unit under a page zoom** (owner release of 2026-12-09, in v0.58.0, on Mini Games' night sheet of 2026-12-09, "Kit findings"). Under a CSS `zoom` on a game's root the probe mixed window px (`getBoundingClientRect`) with page px (`clientWidth`, computed font sizes, the tokens): every text at a zoom under 1 was "outside the tokens", every fitted root at a zoom over 1 "clipped", and the kit's 1 px screen-reader box counted as seen above 1. The text tokens are now resolved inside the element's own parent, a fitted root's client box is scaled by the page zoom (`unit` in `probeBase.ts`, the rect width over the layout width), and `shown` divides by it. No way to declare an intended clip was added: the sheet names no real case of one. [src/testing/probeBase.ts](../src/testing/probeBase.ts), [src/testing/probeText.ts](../src/testing/probeText.ts), [src/testing/probe.ts](../src/testing/probe.ts), [src/testing/probeZoom.test.ts](../src/testing/probeZoom.test.ts).

- **K164 — A cheer pose, the root's view mark, and no unused exports** (owner release of 2026-12-09, in v0.58.0). `figureSvg` and `Figure` take `pose: 'cheer'`: both arms up, mirrored, static (animations stay BACKLOG 144). `useDockView` marks `<html data-sk-view="desktop|phone">` while a component reads it, documented as a CSS hook, not a switch point. `MID`, `buildOf`, `NECK` and `visuallyHidden` were exported and used by no one outside their file; they are no longer exported, and knip is clean. [HANDBOOK.md](HANDBOOK.md#the-docks-view-on-the-pages-root-since-v0580-k164), [src/figureSvg.ts](../src/figureSvg.ts), [src/react/dockSight.ts](../src/react/dockSight.ts).

- **K165 — One nightly static-analysis workflow, report only** (owner release of 2026-12-09, in v0.58.0). `.github/workflows/static.yml` (template `docs/templates/static.yml`) runs zizmor 1.33.1 and actionlint 1.7.12 over the workflows, jscpd 5.4.3, Semgrep 1.188.0 with its default rules and dependency-cruiser 18.9.1 with the kit's `.dependency-cruiser.cjs` (template `docs/templates/dependency-cruiser.cjs`), each its own job, pinned and installed for the run: no devDependency, no lockfile change. Nightly and by hand only, never on a pull request, never failing for a finding, red only where a tool cannot run. Stryker is left out: it was not run under 30 minutes on the kit (BACKLOG 142 stays open). Hand-checked at the build: dependency-cruiser on the kit's sources finds one import cycle (`compareCapture.ts` and `compareEntries.ts`), left for its own change. The templates are not docs-only for CI. [HANDBOOK.md](HANDBOOK.md#check-tiers-since-v0560-k150), [.github/workflows/static.yml](../.github/workflows/static.yml), [tests/static-nightly.test.ts](../tests/static-nightly.test.ts).

- **K166 — Pester runs from a script file, and the guard's rule on quotes is stated as it is** (owner release of 2026-12-09, in v0.58.0). CI calls `pwsh -NoProfile -File ops/test/run-pester.ps1` instead of an inline `-Command` string. CLAUDE.md said a `;`, `|` or `&&` inside quotes passes; the command guard also judges the string given to `bash -c`, `sh -c`, `pwsh -Command` and `cmd /c` as a command line of its own, so that was not true for those: the sentence now says so (the guard is the truth). TypeScript 7 (Renovate #153) is not merged: `typescript-eslint` does not support it yet (BACKLOG 148). [ops/test/run-pester.ps1](../ops/test/run-pester.ps1), [CLAUDE.md](../CLAUDE.md), [HOW-TO-CHECK.md](HOW-TO-CHECK.md).

- **K167 — Every shared switch point is measured in root-font steps** (owner decision of 2026-12-09, in v0.59.0; a second kit version on the same day is allowed). Reason: Bingo's sweep on v0.58.0 (Sweep 48378286077) had 73 findings, all at the 32 px root font: the phone/desktop switch counted only the window's CSS px, so a 1280 × 720 window at 32 px kept the desktop layout and the fit hit its 0.6 floor. People who set a very large browser font need the layout to reflow (WCAG 1.4.10). The fit floor stays 0.6, the sweep keeps its 32 px case, and no switch point is added (K155): the same points, in rem (the px value at a 16 px root font divided by 16): the phone layout under 56.25 rem wide or in portrait, its steps at most 40, 37.5 and 25 rem and under 22.5 rem wide, the low strip and the call slot under 47.5 rem high, the phone's open chat at most 40 rem high, "Signed in as" from 100 rem wide, the result's two columns from 56.25 rem wide. One function (`src/viewMarks.ts`) decides from the window's size and the computed root font size, on load, resize and `sk-root-font` (a media query in em would follow a browser's font setting but not a root font set on the page, as the sweep and sk-compare set it), and marks `<html>`: `data-sk-view="desktop|phone"` and `data-sk-under-640`, `-600`, `-400`, `-360`, `data-sk-two-columns`, `data-sk-signed-in-as`, `data-sk-low-strip`, `data-sk-low-sheet`. The kit's CSS switches on these marks (`:where(html[…])`, the specificity the media query had); no media query on a width, height or orientation stays in `css/` (tests/switch-marks.test.ts), and `useDockView`, `useHeaderFold` (`foldBelow` counted at a 16 px root font), `useDockReserve` and the call slot read the same function. At a 16 px root font nothing changes at the kit's check sizes, except that a square window is a phone in the script too, as it already was in the CSS. [HANDBOOK.md](HANDBOOK.md#a-screen-meant-to-fit-k127), [src/viewMarks.ts](../src/viewMarks.ts), [showcase/switchPoints.spec.ts](../showcase/switchPoints.spec.ts).

- **K168 — The fit's guarantee for every game** (owner decision of 2026-12-09, in v0.60.0). The requirement: a game screen shows everything in one view with no scrollbar; text never goes below the 14 px floor (the fit floor stays 0.6); the docked chat strip never leaves 100 to 190 px; a screen meant to fit fits at every desktop window from 1024 x 600 up, at any browser zoom and any OS display scale (the owner's own windows are must-fit cases: 1920 x 1080 at Windows 150 % is about 1280 x 630 CSS px at devicePixelRatio 1.5, 1920 x 1200 at 150 % about 1279 x 663). A screen scrolls in two cases only: in the phone layout (the K167 switch points) and in a window under 1024 x 600 where the fit at its floor cannot hold it; there a screen that is still a few px too big scrolls as a whole, is not shrunk further, does not switch to the phone layout, and nothing is cut. No game-own zoom or size rule (K155). Found with Mini Games on 2026-12-09: the fit did not refit when the root font changed, a box could clip below the floor, and the kit's bars stayed at 1 while a fitted root grew to 1.5. The kit therefore: (1) `fitsIn` keeps 1 px of the box back for rounding (it let 0.5 px over), and a measured root's own padding and border after its last part count, so a fitted screen is never one pixel over its box on either axis; (2) a fit also listens to `watchView` (load, resize, `sk-root-font`) and to the root font size itself, through a 1 rem gauge that a ResizeObserver watches, so a browser's font setting refits without a resize (no second mechanism: `src/viewMarks.ts`); (3) at its floor and still over, the fit marks the root, and the box that holds it, `data-sk-fit="scroll"` (else `fit`): the box scrolls as a whole whatever `overflow` the game gave it (`!important` in `css/fit.css`), as a kit scroll box (thin scrollbar K141, "More below" K135); (4) the kit's game bar and phase strip grow with the page's fit above 1, by `max(1, --fit)` up to the shared 1.5 (`--sk-bar-scale`; the fit of a screen that fills the page is published as `--sk-fit-page` on `<html>`, since a bar sits beside the fitted root, not in it); below 1 nothing changes, the 44 px targets stay, and the fit never scales the docked strip (`--sk-dock-strip-height`, 100 to 190 px). The probe reports a `scroll` mark at 1024 x 600 or more at the default root font in the desktop layout (`fitScrolls`), besides the clipped content inside a fitted root it already finds. The proof is one showcase spec on a fitted test screen, `showcase/fitGuarantee.spec.ts`, in the sweep workflow's `fit` job and nightly, not per pull request. **The app header grows too** (owner decision of 2026-12-09, v0.60.1): its padding, gaps, emblem, pills and text grow by the same `--sk-bar-scale` (text never past the next larger token, targets stay 44 px, below 1 nothing changes); its fold is decided at scale 1, so it never depends on the fit, and the unfolded header grows only as far as it keeps one row. **After v0.60.1 the kit's sizes and layout are frozen until a game is in production** (owner decision of 2026-12-09): new size or layout wishes go to BACKLOG as "after the freeze"; a defect the owner sees is still fixed. **Corrections of 2026-12-10** (v0.60.2, a defect fix under the freeze, no new size rule, floors, ceiling and the 14 px text floor unchanged; source: Bingo's adoption of v0.60.1, its docs/concepts/kit-adoption.md §27): (1) a layout that fills its box (a grid or flex that takes the height the docked strip leaves, K127) never fitted, since a part as high as the box always left no pixel back: a part that ends flush with the box's bottom edge is measured at its natural height (its stretch turned off for the measure), so what counts is content that does not fit, and a fitted screen still shows no scrollbar and nothing over; (2) the settled scale is the largest on a fixed grid (a hundredth), so it depends on the box and the screen only and a larger window never settles on a smaller scale (it was within 1 % of the largest and where it fell depended on the first guess); (3) a fit that measures against a box whose size its own result changes settles: the size the fitting left is noted, and the echoes of one fitting (a new size that follows it within a second with nothing outside to explain it) fit again at most three times in a row (Bingo's host console against the docked box ran 30 minutes at full CPU); (4) the probe accepts the sizes of the kit's own grown bars, at the `--sk-bar-scale` the page resolves where the element is (the app header takes a scale of its own between 1 and the page's); (5) sk-compare takes the owner's two windows, 1280 x 630 and 1279 x 663 at a device pixel ratio of 1.5, beside 1920 x 950 and 390 x 844 (owner rule of 2026-12-09). **Corrections of 2026-12-11** (v0.60.3, again a defect fix under the freeze with no new size rule; sources: Mini Games rounds 15-16, Cases, Bingo §28): (1) a fit root that is a row of a grid keeps the height its content needs in the phone view (the grid's height is released while the fit measures and runs, `data-sk-fit-grow`), also at a large root font; (2) a part is counted at its natural height also where a grid or a height of its own squeezes it, so fixed parts that overlap are seen, and the probe names two fixed parts of a fitted root whose boxes overlap by more than 1 px (`fixedOverlaps`); (3) a box with its own scroll limit (`overflow` auto or scroll) is a designed scroll area, not hidden content; (4) "More below" has a line of its own that the box reserves while it scrolls, so no row lies under the words (the thin scrollbar rule and the fade's look stay; a game draws no line of its own and sets no `--sk-scroll-gap`); (5) the preview frame (`sk-preview`'s stand-in switch) takes no window space, so the game's frame has the website's size; (6) a fitted root with a height of its own below its box's is measured against that height, so the standalone Bingo spectator is no longer "clipped" and `self: true` is not needed for it; (7) the probe waits until no animation or transition runs (at most 2 s, the game's declared motion excepted) before it measures, and says so in the finding; (8) a fitted box that is laid out with no height while content stands in it is never "fits": it settles at the floor and scrolls, and the probe names "content in a collapsed box" (detection, no minimum height, no new size rule: Mini Games' scene object at 32 px is the game's own fixed screen, `docked.css`); (9) a scroll box whose height follows its content and that the strip's line makes taller keeps its mark, so it no longer changes size on every frame (the "ResizeObserver loop" notice, Cases). Before the tag the kit is swept against Bingo, Mini Games and Cases on this branch: a finding with a kit cause is fixed, one with a game cause is listed per game and not worked around (owner decision of 2026-12-11). [HANDBOOK.md](HANDBOOK.md#the-fits-guarantee-since-v0600-k168), [src/fit.ts](../src/fit.ts), [src/fitScroll.ts](../src/fitScroll.ts), [src/fitPage.ts](../src/fitPage.ts), [showcase/fitGuarantee.spec.ts](../showcase/fitGuarantee.spec.ts).

- **K169 — Five working principles, for every repository and every topic** (owner decision of 2026-12-10, docs only). Reason: on 2026-12-08/09 each game solved the same need (fitting every window) on its own, every own solution broke at another size, and fixes were piled on symptoms; it cost days. The lesson is general: (1) one solution for everyone, in the kit (or the website for its own things), a missing piece is reported as a "Kit finding", not built; (2) the goal in numbers first, set by the owner, then built, everyone measuring against it; (3) compute and look (amended 2026-12-12, K171; before: "compute, do not look"): numbers say whether a rule holds, the kit proves a solution once with seeded samples and the hard cases and a project checks that it uses it, and a person looking at the full-size picture says whether it makes sense; (4) cause before fix: a finding is traced to its cause, the same symptom is not patched in several places; (5) done means frozen: when the target is met and the owner has seen it, new wishes are collected and only a defect the owner sees is fixed. First application: K155, K156 and K168. [HANDBOOK.md](HANDBOOK.md#working-principles-k169), [CLAUDE.md](../CLAUDE.md), [ADOPTION.md](ADOPTION.md).

- **K170 — "More below" is a border, its words are out of flow; the watcher keeps to what this release owns** (owner decision of 2026-12-11, v0.60.4; BACKLOG 153, a defect fixed now). Reason: v0.60.3 drew the sign as a sticky line inside the scroll box, so rows could pass under it, the box's height depended on whether the sign showed, and a line hold kept the sign after a window resize (Bingo's held match, 1024 x 600 to 1280 x 630 to 1279 x 663). Decided: (1) while a box scrolls, the strip is the box's own bottom border, `--sk-scroll-fade-height` high (the sign's line height); the kit sets `box-sizing: border-box` on `.sk-scroll-box`, so the outer height is the same with the strip and without it; "scrolls" is judged with the strip released; (2) the words "More below" are the box's `::after`, `position: fixed`, anchored to the box (`anchor()`, `position-visibility: anchors-visible`), out of flow, over the border; they need anchor positioning (Chrome 125, Firefox 147, Safari 26), without it the strip stays and the words are not drawn; (3) they show only while the box's bottom edge is visible: `watchMore` marks `data-sk-edge` (`cut` or `seen`) from one IntersectionObserver, no new size or threshold; (4) the old line hold and `--sk-scroll-fade` are gone; (5) a change seen in a ResizeObserver callback is written a frame later, and the fit starts the watcher in a frame, outside its own observer delivery. Gate (the probe, `src/testing/probeSign.ts`, run on all three games on the final kit): G1 `signOverlaps` 0, G2 `signJumps` 0, G6 `signWords` 0 (the words' box lies in the box's own strip and in its visible part), G3 narrowed to what this release owns: notices with the watcher on minus notices with it off at most 0 per game and size, and G4 Bingo's resize sequence ends like a fresh load where the kit's marks match the page's layout. Not this release's: notices that remain with the watcher off come from the games' own observers (findings per game in [DELIVERY.md](DELIVERY.md)) and from the kit's fit observer (BACKLOG 154, no change to the fit in this release); Bingo's own-row pin (`Standings.tsx`) is Bingo's. [HANDBOOK.md](HANDBOOK.md), [src/scrollMore.ts](../src/scrollMore.ts), [css/scroll-box.css](../css/scroll-box.css), [src/testing/probeSign.ts](../src/testing/probeSign.ts). Addendum (owner decision of 2026-12-12, v0.60.5, `docs/notes/strip-room.md`): the strip is as high as the words need, `calc(var(--sk-font-size-small) + var(--sk-space-1))`, 1.375rem (22 px at a 16 px root), instead of `--sk-space-3 * 1.5` (2.25rem): a size change inside this fix, the freeze otherwise stays. Options C, D, E and a pinned-row slot are not now (BACKLOG 156, 157); the fit's first pass starting at the ceiling is BACKLOG 155. Gate: the probe 0/0/0 on Mini Games and Bingo at four sizes. Addendum (order of 2026-12-12, v0.60.6): `--sk-scroll-fade-height` is defined once, on `:root` (the same formula and strip), so a game reads it anywhere and never copies the formula.

- **K171 — A change is proven by a played match that is watched and looked at** (owner decisions of 2026-12-12, for the kit and every game, relayed by the Mini Games, Cases and Bingo planners; docs, in v0.61.0). Reason: the probe, the sweeps and the owner-view checks were green for days while the owner found faults within minutes of real play. Mini Games: a live feed's last line cut without "More below", a pinned row over another row, a name past the room's edge (the checks open each screen at the start of a phase; these faults appear later in play). Cases: at 1280 x 630 at 150 % with 24 owned cases the stage canvas shrank to a thin bar while every check passed. Bingo: the drum stalled and the ball never visibly rolled out, the last number reached "Last numbers" late, season marks were unreadable dots, scrollbars and cut lines at 1280 x 630 at 150 % that the pictures missed; the owner-view helpers ran with reduced motion on. A fixed moment is a sample and can miss a fault that appears later. Decided: (1) K169's principle 3 is "compute and look": numbers say whether a rule holds, a person looking at the full-size picture says whether it makes sense, and a green measurement never replaces it; (2) every rule that lets a part shrink or grow states where it stops: big enough to read as itself, or not shown; (3) the proof of a change that can alter a screen is one played demo match, with animations on, from lobby to final result, in every role, at 1280 x 630 and 1279 x 663 at 150 % and 390 x 844, with the hard cases forced; the probe follows the whole match, and the pictures are looked at by the author and then the planner before the owner tests; (4) only the last run's pictures are kept, and the full sweep runs only at night; this replaces the rule of 2026-12-10 that the 150 % windows run only nightly; (5) a kit release that can alter a screen is proven that way in each game that uses the changed part before it is tagged, and the delivery proof is recorded in the release's own pull request. [HANDBOOK.md](HANDBOOK.md#a-played-match-proves-it-k171), [RELEASING.md](RELEASING.md), [CLAUDE.md](../CLAUDE.md).

- **K172 — The played-match proof tool, sk-play** (owner decision of 2026-12-12, v0.61.0). Reason: the owner checks a played match himself in minutes, and many windows are checked every night on GitHub, not on the owner\'s PC. Decided: (1) a game gives a play script that starts its demo match and names its phases and roles; `playMatch` (testing entry) plays it in every role and window and writes one self-contained picture page, a new run deleting the previous output; (2) the day set is the owner\'s two 150 % windows and the phone, the night set 13 windows with a 24 and a 32 px font; (3) a reusable workflow plays the night set on a game\'s schedule, report only, pictures kept one day; (4) every game plays nightly: the repositories are public, where standard runners are free; no paid setting without the owner. Found while building it and fixed: the probe\'s text-size rule measured one hidden span at a time and held a large page for most of a second; it now measures them all in one style pass. [HANDBOOK.md](HANDBOOK.md#the-played-match-sk-play-since-v0610-k172), [src/testing/play.ts](../src/testing/play.ts), [.github/workflows/play.yml](../.github/workflows/play.yml).

- **K173 — A scrolling list box shows whole rows only** (owner decision of 2026-12-12, relayed by the Mini Games planner; v0.62.0; it reverses the "not now" of the same day for option E of `docs/notes/strip-room.md`). Reason: the first played-match run (Mini Games round 21, 42 pictures at 1279 x 663 at 150 % and 390 x 844, kit v0.60.5) showed a cut row above the "More below" strip in nearly every list box, and Bingo and Cases have the same. Goal: in every list box that scrolls, at every window the fit guarantees, only whole rows above the strip, at rest and after each scroll step; the box never grows past its room; the fit's scale does not change and no "ResizeObserver loop" notice comes from it. Decided: (1) one helper in the kit, opted into per box (`ScrollBox wholeRows`, `useWholeRows`), from Bingo's hook; (2) the box is not made shorter: its transparent strip border widens over what is left of a row, so its outer size stays and the fit cannot see it; (3) after a scroll a cut top row moves out of view in the scroll's direction; (4) stop point (K171): where not one whole row fits, the box keeps its room and scrolls as before, and a row taller than the view is scrolled through; (5) a release that can alter a screen is proven by a played match in each game before the merge (K171), the planner looking at the pictures. The pinned-row slot (BACKLOG 157) stays not now. [HANDBOOK.md](HANDBOOK.md#where-a-part-stops-shrinking-or-growing-k171), [src/wholeRows.ts](../src/wholeRows.ts), [showcase/wholeRows.spec.ts](../showcase/wholeRows.spec.ts).

- **K174 — v0.62.0 is released after the planner's look** (owner decision of 2026-12-13, relayed by the planner). Decided: (1) where the helper leaves a large empty area (Mini Games' "Next round" and lobby figures) it is right, no row is cut; the cause is the game's layout and goes to Mini Games; (2) a box with a sticky row leaving the browser's scroll anchoring is accepted; what it costs (new rows above the reader move the list) waits for the owner (BACKLOG 168); (3) Bingo checks its overlapping cards in its adoption run against v0.61.0; (4) what the run showed about the probe (its cost in a played match, BACKLOG 167; false findings, BACKLOG 169) is the next kit order, not this release. [DELIVERY.md](DELIVERY.md).

- **K175 — A repair must not create a new fault** (owner decision of 2026-12-13, for the kit and every game, relayed by the Bingo planner; v0.63.0). Reason: in Bingo several faults of the last days were created by repairs of earlier faults and found only by chance: standings rows made to report their full width squeezed the recap's column, so the watched cards lay over "Top of the round"; dropping `self: true` pushed the standings past the root's edge; clipping the ball machine to its box hid the rolling ball. Decided: (1) every played-match run is compared with the previous run of the same game and branch, and sk-play does it: NEW / GONE / STAYED with screen or phase, role, window and match time, the counts by kind, and a failing exit for a NEW finding; a finding is matched by screen or phase, role, window and the element's selector, never by pixel values; (2) a NEW finding counts as caused by a change since that run: the author names the commit and line and reworks that change so the old and the new fault are both fixed, with no second patch on top; (3) the report of every run that can alter a screen carries the table, the causes of the NEW findings and the counts by kind; (4) the owner tests only a state whose last run has no NEW finding and no known fault at his windows. [HANDBOOK.md](HANDBOOK.md#a-played-match-proves-it-k171), [src/testing/playCompare.ts](../src/testing/playCompare.ts).

- **K176 — The size and layout freeze ends; v0.63.0 fixes the open defects** (owner decision of 2026-12-13, relayed by the Bingo planner). Reason: the freeze (from 2026-12-09) held until a game was in production, and Bingo is in production. Decided: (1) the freeze ends; (2) v0.63.0 fixes the open defects (the probe moving the page it pictures, BACKLOG 164, 165, and the fit's measured defects 154, 155, 159, 170; 160 and 161 were measured again and not reproduced); wishes stay in BACKLOG for the owner (9, 14, 142-146, 148, 149, 151, 152, 157, 162, 163, 166, 168); (3) a defect that could only be fixed with a size change for the games is written into BACKLOG with its cause and left; no fix moves the fit's floors or ceiling (0.6 to 1.5, text at least 14 px) or changes a size rule; (4) the release can alter screens: a played match in Bingo, Mini Games and Cases, compared with v0.62.1, and the planner's look before the merge. [OPEN.md](OPEN.md), [BACKLOG.md](BACKLOG.md).

- **K177 — A shortened name keeps its first 10 characters** (owner decision of 2026-12-14, all games; v0.63.1). Decided: where a player's name is shortened for lack of room, at least its first 10 characters are always visible; a name of 10 characters or fewer is always whole; past 10 characters an ellipsis may follow, with the full name as tooltip and accessible name. No size rule per window: a part that shows fewer is fixed at its cause. It amends K148 in one place: in a plain list's row, a word of a name that is longer than a whole line breaks (at 320 px with 32 px text a line holds 9 wide letters), where K148 said a name never breaks inside a word; a word that fits a line still never breaks. [HANDBOOK.md](HANDBOOK.md#a-players-name-k177), `showcase/names.spec.ts`. The owner confirmed the amendment of K148 on 2026-12-14.

- **K178 — Sessions must not collide on the owner's machine** (owner decision of 2026-12-14; v0.63.1). Decided: sk-play and sk-compare take the game's own fixed preview port and folder from the game's config (`"seasonalKit"` in its package.json), with no shared default folder; before measuring they read the server's build badge (game and commit) and stop with a clear message where it is not the game and commit under test. [HANDBOOK.md](HANDBOOK.md#ports-and-folders-of-a-game-since-v0631-k178), [DELIVERY.md](DELIVERY.md). Owner decision of 2026-12-14, the same release: sk-preview takes the game's port and folder from the same entry, with no default port. Owner decision of 2026-12-14, v0.63.2: that is undone; sk-preview takes its own port by `--port`, with no default, because it is a second server in front of the game server the entry's port names.

- **K179 — The kit rests after v0.63.1** (owner decision of 2026-12-14): until Bingo, Mini Games and Cases have adopted v0.63.1, except for a defect the owner sees. The repair-audit items that change behaviour are planned as one rework after that (BACKLOG 173). Owner decision of 2026-12-14: the games adopt v0.63.2 in place of v0.63.1, and the kit rests until they have.

- **K180 — Freezes of running animations caused by refits are removed in the kit** (owner decision of 2026-12-14, all games; v0.64.0): a refit that stops a running animation is removed at its cause in the kit, for every game, with no workaround in a game. This lifts K179's rest for this release. Owner decision of 2026-12-14, the same release: the games adopt v0.64.0 in place of v0.63.2, and K179's rest then counts from that adoption.

- **K181 — When a state is ready for the owner's test** (owner decision of 2026-12-14, all games and the kit): there is no NEW finding at rest and no known fault at the owner's windows (1280x630@1.5, 1279x663@1.5, 390x844). Findings taken while something moves are listed separately, each with its picture, for the owner's decision; they are neither dropped nor counted by a rule, and the owner decides on every NEW one of them himself. It amends K175 (4) in this.

- **K182 — The working routine for faults** (owner decision of 2026-12-14, all games and the kit): a fault found during work is fixed right away, cosmetic ones too, and a report comes only when no known fault is left; a fault the last change caused is solved by reworking that change; a spot repaired more than once is reworked at its cause; each change gets a small test of what changed, one larger test comes at the end, without played matches or long runs; a matter for the owner waits as a question while everything else is finished; every kit fix is general, and a game that uses a part wrongly goes on that game's list. The routine is in HANDBOOK "The working routine for faults".

- **K183 — "More below" also shows for a panel's rounded bottom edge** (owner decision of 2026-12-15, all games and the kit; v0.64.0): when only the rounded bottom edge of a panel is below the visible area, the "More below" sign shows, as v0.64.0 does. This closes BACKLOG 160. The refit pauses (BACKLOG 158) wait for Bingo's measurement after it has adopted v0.64.0.

- **K184 — The refit's remaining freeze is removed at its cause in the kit** (owner decision of 2026-12-14; v0.64.1, all games): Bingo's measurement on v0.64.0 (one round, 1280x630@1.5) showed every refit at the change from the waiting room to the round, none during the draws, with tasks of 123 to 408 ms and frame gaps up to 667 ms. v0.64.1 makes the fit itself cheaper without changing how a screen looks at rest: the next scale tried is where the line through two measurements crosses the room (up to the ceiling at once where the parts take no more room at a larger scale), the parts that end at the box's edge are read in one layout, and the scale a search ends on is not measured a second time. A new screen still starts at 1: starting it at the scale its box last held made 2 of 170 Mini Games looks a hundredth different, and a scale at rest does not depend on what the box held before. The moment a screen is fitted is `data-sk-fit-scale` on its root, before the first paint; `sk-after-fit` holds an animation paused until then. The goal is no task of the kit's fit over 50 ms at a screen change; what the measurement shows of it is in docs/DELIVERY.md "v0.64.1 for the games". What can only be reached by changing how screens are sized is the owner's to decide.

- **K185 — The kit faults of Cases' and Mini Games' measures on v0.64.0, and Bingo's, are fixed generally** (owner decision of 2026-12-15, all games; v0.64.2). Decided: (1) the "More below" sign of a list that shows whole rows stands under its last whole row; (2) a result frame on a phone does not nest a scroll box in a scrolling page: where the floors of its reveal and places are more than the box, the reveal shows whole and the part scrolls once; (3) the fit counts a part with paint containment by its own box; (4) the game bar on a phone keeps a clear gap between two facts; (5) a fit searches again as a new screen where the last scale led to a screen that does not fit, so the fit after any window change equals a fresh load's; (6) a screen fitted down to its floor says so (`data-sk-fit-floor`); (7) the fit reads what is in a part once, not at every measure; (8) the probe's covered-parts check takes one target to a step; (9) a docked screen is never less high than its dock needs. The measure of what a content change costs (Cases, Bingo) is in docs/DELIVERY.md "v0.64.2 for the games".

- **K186 — Nightly runs check the current state, and every order starts with them** (owner rule of 2026-12-15, standing, the kit and every game): (1) every nightly workflow (the browser suite in every browser the project supports, the played match, the layout sweep, the security and quality jobs) runs on `master` with the kit version `master` uses; when that version changes, a workflow that names a kit version moves to it in the same change, and Renovate keeps such pins current too; (2) every order begins with the last nightly runs (`gh run list` per workflow): anything red, and every finding a nightly run lists, goes on the order's fault list and is fixed under the routine (K182), not reported apart; a run that could not run at all (install, timeout, runner) is an obstacle and is removed. In the kit: `browsers.yml` (Firefox and WebKit showcase, nightly), a Renovate manager for the kit's workflow pins and `tests/renovate.test.ts`, which holds every pin in the workflows, templates and docs to the kit's version. [HANDBOOK.md](HANDBOOK.md) "The nightly runs", [HOW-TO-CHECK.md](HOW-TO-CHECK.md) "Nightly and before a release".
- **K187 — Firefox's whole-rows tolerance, and a button breaks only a word longer than its line** (owner decisions of 2026-12-16): (1) the 1.5 px that Firefox is allowed in the whole-rows fractional-box test (`showcase/wholeRows.spec.ts`) is accepted; (2) `.sk-btn` keeps `overflow-wrap: break-word` (K177: a break inside a word only for a word longer than the whole line) and is kept from being set wider than its room (`max-width: 100%`, a block, not a flex or grid container, so its least width is its longest word), not given `overflow-wrap: anywhere`, which lowers every word's least width and breaks words that fit a line in a narrow row of buttons; released in v0.64.3. Checked at 1280x630@1.5, 1279x663@1.5 and 390x844 in Chromium and Firefox on the games' button rows.
- **K188 — Kit faults of Mini Games’, Bingo’s and Cases’ measures on v0.64.3** (owner decisions of 2026-12-16, all games; v0.64.4). Decided: (1) the kit fixes, in this release, the floor mark that fed back into the fit, the open phone chat sheet’s least height and the inherited "More below" lift; (2) the open phone chat sheet always keeps its heading, its hint and at least one message line, counting what the game puts in the sheet body; (3) an open kit menu, popover or sheet that is meant to lie over the page is known to the probe as intended by the kit itself; no game declares it.
- **K189 — A button keeps K187’s word rule in every browser the games run in** (v0.64.4): an element button is centred by the browser; a link button is a flex column where `align-content` does not centre a block (WebKit before 17.4); a button that holds elements is a wrapping flex row with its gap.
- **K190 — Four answers to the questions of v0.64.4** (owner decisions of 2026-12-16; v0.64.5): (1) K138 stays: a result always shows its first three placings wholly without scrolling, in every game; on a phone, where the whole reveal would push the placings out of the first view, the placings come first and the whole reveal follows below them, so the page scrolls once with one "More below"; the kit's result frame does it for every game; (2) the layout sweep's wait of 450 ms after a change stays, and the nightly runs confirm it on Cases' ceremony; (3) a block that is not a list row is kept from the whole-rows cut where it is over half the box; (4) Mini Games removes its rule `.match-docked > .sk-docked { min-height: 0 }` when it adopts the next kit version.
- **K191 — CI pulls no image from Docker Hub** (planner note, 2026-12-16; v0.64.5): a shared runner meets its anonymous pull limit. The kit names its images at Google's public mirror (`mirror.gcr.io`), ZAP at its own copy on GitHub's registry, same versions and digests; the reusable release image and scan send a project's own Docker Hub pulls through the mirror. No registry account.
- **K192 — Mini Games holds its adoption until the chat sheet keeps no measuring styles under the website’s policy** (owner decision of 2026-12-17; v0.64.6). The fix ships as a small release of its own, and the kit’s showcase and browser specs run under `style-src 'self'` from then on.

## 2026-12-17

- **K193 — The kit builds the pinned slot of the viewer's own row** (owner decision of 2026-12-17; v0.65.0, BACKLOG 157), reversing the "not now" of 2026-12-12: while the viewer's row in a scrolling list is out of sight, a copy stands at the box's edge, never twice, measured without moving what decides it.
- **K194 — Standing rules of every release** (owner decisions of 2026-12-17): (1) a release's DELIVERY section starts with whether anything visible changes and which screens a game must look at when adopting ("nothing visible" when so); (2) the kit tests the way games use it: under the website's `style-src 'self'`, in Firefox and WebKit, at a large root font, with a game's own content in kit parts; (3) comparisons after a change use fixed, hardest test data; the nightly runs add one random case per game a night, a case they find goes into the fixed data, the fixed set stays small, and a nightly run stays within about one hour; (4) a game that needs something the kit lacks reports it before building it.
- **K195 — The fold on a phone, grouped lists and the frames’ px minima** (owner decisions of 2026-12-17; v0.65.1): (1) where moving above a heading would leave more than a sixth of the view blank above "More below" and the heading is whole, the fold cuts the first row below it instead; (2) a list with headings between its rows keeps the room of its cut; (3) the px minima of the frames’ container steps stay, and BACKLOG 149 is closed.
- **K196 — Seasonal Target's overlap is not a kit task yet** (owner decision of 2026-12-17): Mini Games looks at the next-round panel over the standings in its first nightly run on v0.65.1 and sends a measurement only if the cause is the kit's.
- **K197 — A game's drawing gets its box from the kit** (owner decision of 2026-12-17): a kit part publishes, for a fitted or docked screen's drawing area, its usable width and height at the current fit, the floor it may not go under, and a notice when that box changes. It keeps within the fit's rules so nothing loops, and costs no long task.

## 2026-12-18

- **K198 — Owner decisions of 2026-12-18 on v0.66.1 and v0.66.2; v0.66.3**: (1) Mini Games gives the Target result's name column a least width when adopting (K177), no kit change; (2) a fitted box whose height is its content's stands at the scale it fits, not at the floor (BACKLOG 175 closed), with Cases' phone stage pictured before and after for the planner; (3) Target's round with Players open at 1024 x 600 is drawn smaller beside the panel by Mini Games, no kit change; (4) the allowed Vite minimum is 8.3.7 (GHSA-p4f5-76q4-ffq7), and security updates are always taken along without asking; (5) 67-97 ms per step on Cases' phone stage is accepted (BACKLOG 158); (6) the fit counts a part's bottom margin; (7) the package ships docs/DELIVERY.md and the pinned copy covers its slot whole at every scale.
- **K199 — Owner decisions of 2026-12-18 on the v0.66.3 questions**: (1) the Cases phone-stage pictures are not published on a shots branch, the planner has looked at them, and the local folder is deleted; (2) Mini Games drops its `.room-result-rows` marker when adopting v0.66.3; (3) a part's bottom margin counts, as released, and a game that wants air outside sets it on the box; (4) the kit rests until the games have adopted v0.66.3.
- **K200 — Owner decisions of 2026-12-18 for v0.66.4**: (1) the fold stands below a part's whole foot (border and padding), in every case, not only below a border; (2) the phone game bar keeps the screen's space above it as at its sides; (3) the kit gives a part a way to know whether it fits pinned in the docked screen's room in sight (`usePinFit`), so a game deletes its own observer; (4) Mini Games' Seasonal Target result at 0.6 is measured first and built for only if the kit's own limit shows; if it is the game's layout it becomes a question with the numbers (BACKLOG 176); (5) the fit refits when the document's style sheets change, and a game can ask for one refit with the `sk-refit` event, at no cost in normal play; (6) merge approved once done, the delivery proof before the merge, CI on the merge commit, the tag, and a DELIVERY section that starts with what is visible.
- **K201 — Owner decisions of 2026-12-18 for v0.66.5**: (1) the pinned own row's copy reaches the box's clip edge at every display scale, fixed at its cause (the copy is held 1 px past the edge, one outward cover, none under a pinned head) and the v0.66.3 covers that hid a pixel of the neighbouring row are gone; (2) a list's least height includes the "More below" strip whenever the box's content goes on past the counted rows, rows or not (three whole placings stay); (3) Mini Games' Seasonal Target stand-in strip is measured first, and the fit is not changed for it; (4) a finding is fixed only after the kit saw it in the exact state in a scratch clone of that repository on its working branch, and a release is checked in the real games before it ships (docs/HANDBOOK.md "Checking a release in the real games"); (5) the games adopt on DELIVERY's per-repository "checked in" statement without a test of their own; (6) the fit page's value is written through the CSS object model into the kit's own rule, because WebKit refuses a constructed style sheet under the website's policy.

- **K202 — Owner decisions of 2026-12-18 for v0.66.6**: (1) the pinned own row keeps a game's own shadow: the game sets `--sk-own-pin-shadow` (a `box-shadow` list) on its row and the kit puts it in front of its own edge cover, which stays `!important`; a game that sets nothing has the cover alone, and no game-specific rule is built for Bingo's accent bar; (2) the repair audit's report moves from the branch `notes/repair-audit` into master's docs (`docs/notes/repair-audit-2026-12-13.md`, where BACKLOG 173 points) and the branch is deleted; (3) the two nightly browser flakes (docs/OPEN.md 177) are not touched until the next night's results are read, and TypeScript 7 stays open until `typescript-eslint` supports it.

- **K203 — Owner decision of 2026-12-19 for v0.66.7**: a screen's fit is a function of its current content and the window only, never of the order or path by which it was reached (fresh load, refit, a resize away and back). Three causes were found and fixed where they sit, with no second search pass and no repeat-until-stable logic: (1) a list's least height was read with the pinned own row's copy on show or hidden, whichever the moment held (`src/leastPin.ts`); (2) the first fitting of a screen read text sizes that scale only on a marked root, which was marked at the end (`src/fitSettle.ts`); (3) a refit began its search at the remembered scale, a load at 1, and the used height is not monotone in the scale (`fromOne`; the memory answers only where it holds). The cost: a refit whose memory no longer holds costs one more layout. Owner decision of 2026-12-20 (same release): the reading's blind spot of BACKLOG 179 is fixed at its cause now, as a screen depends on it: a fixed part that stands below a box that scrolls or clips between it and the fit's box counts the px as used (`src/fitClip.ts`), with no game-specific rule; the 1 px step of seasonal-target-next-round at 1280 x 630 (0.66 to 0.65, one px of counted copy room) is accepted. Mini Games' Seasonal Target player result stays at the floor on every path: its right column needs 42 px more than the room at 0.6, which is the game's layout (BACKLOG 179).

- **K204 — Owner decision of 2026-12-21 for v0.66.8**: a list moves only by the user. While the user scrolls, and after the user has scrolled and let go, a list stays exactly where the user left it, and a row may stand half under "More below". Whole rows apply only where a screen is newly shown, or its content or size is newly laid out without a user scroll; the box is set once, and a scroll the kit makes triggers no other pass. The first three placings stay visible without scrolling (K138), unchanged. Causes found and removed, not patched: the whole-rows watcher planned again at the end of every scroll (`watchRest`) and wrote `scrollTop`, the cut and hidden rows; the fold watcher changed the strip by scroll position at the end of a scroll; a cut had no limit (a blank band of 61 % of the view); and Chromium at a display scale of 1.5 or 2 gives a wheel over a box's border to nobody (BACKLOG 180). The one deliberate kit write at a scroll is the strip wheel itself (`src/scrollStrip.ts`), which is the user's own wheel, moved by the distance the browser would have given it. Where a choice was open the one closest to this decision was taken: a cut larger than half the view is no cut.

- **K205 — Owner decisions of 2026-12-21 for v0.66.9**: (1) the strip wheel is the user's own scroll and stays (K204); (2) a cut larger than half the view stays no cut; (3) a vertical swipe that starts on a box's strip scrolls that box exactly with the finger, as a swipe on its rows does, and stops where the finger leaves it: nothing moves after the user lets go, so the kit adds no momentum and writes nothing after the touch ends (`src/scrollStrip.ts`; the browser's touch slop of 15 px is lost on the rows, so the strip follows from the same point and both end in the same place; a sideways swipe is the browser's); (4) the kit's `overscroll-behavior: auto` on a box that does not scroll stays; (5) Bingo opens its held matches DNSA9S and NXYP5J on v0.66.8 itself; (6) Mini Games adds Bomb Defusal and Mind Games to its review tool; (7) the strip's wheel step is checked against the rows' step in Chromium before it is touched: they are equal (BACKLOG 183), so it is left as it is; (8) the v0.66.8 delivery proof is written into docs/DELIVERY.md in this release, and a DELIVERY section starts with what is visible, then the per-repository statements. Owner decision of 2026-12-22 (same release, Mini Games `seasonal-target-round` at 390 x 844): (9) a whole-rows cut is made only where it leaves at least one whole row above the strip and the band is smaller than the row it hides; otherwise the box is not cut, only its strip, by default for every game and with no option; the v0.66.8 half-view limit and this are one limit in `footCut` (`src/wholeRowsPlan.ts`): smaller than the row it hides (the row alone; a heading above it is not counted) and no more than half the view; whole rows still apply only where a screen is newly shown, and nothing moves after the user scrolls (K204); (10) the strip carry (wheel and swipe) is for Chromium only, the one browser that gives the border to nobody and reports a wheel divided by the display scale: Firefox and WebKit scroll the strip themselves (the nightly measured 150 px for a step of 100 with the carry on).
- **K207 — Owner decisions of 2026-12-22 for v0.66.11**: (1) a fitted part may be marked `data-sk-gives-way`: where the screen does not fit at scale 1 with it, it is dropped before anything is scaled below 1 (the last in document order first, only as many as needed); where the screen fits at 1 with it, it stays; Mini Games' Mind Games winners' board is the first user (hidden in the desktop view until now as an interim); (2) where the strip would cut a heading in half, the heading moves below the fold with its row, and a band smaller than the heading is accepted (Cases' organiser result at 1280 x 630 and admin settings at 1279 x 663: bands of 25 and 35 px); (3) the final check compares the fit scale of every screen with the previous release in a table and treats any drop as a fault to explain (HANDBOOK "Checking a release in the real games"). Reading (measured, the owner may correct it): the Seasonal Target standings scale of 0.60 against 0.76 on one build is the game's tie order (host row first or own row first, a least of 153 px against 112 px), not a kit change, so no kit rework is made for it (BACKLOG 179 a); a list's least height that stands out of a panel that cuts it for good takes the room the panel gives it (`src/leastRows.ts`), as the round log of Mind Games' host view needed; a whole-rows pass judges the strip again after it releases the cut (`rejudge`, `src/scrollMore.ts`), so a box whose rows fit shows no strip. Addenda of the same day (Bingo's pre-test round): (4) when a screen is newly shown, whole rows, the rows above a pinned own row included: a row cut through its text above the pin is a fault, so above a pin the band is cut within the half of the view (`footCut`); a half row under the strip stays allowed (K205); (5) a row keeps its own height: the kit never stretches rows to fill the room under the last whole one (`spread` removed from `src/wholeRowsRoom.ts`); (6) a box never changes its height because of the sign: a box with a limit on its height keeps it with and without the strip (`border-box`), and a box whose height follows its content has no strip (`limited`, `src/scrollLimit.ts`), a row moved by a transform past it being no content to scroll. Reading (6) (measured, the owner may correct it): Bingo's standings box has `height: auto` and no maximum, its strip border came for half a second at each draw because a sliding row stood 1 to 18 px past it; reserving the strip on every box was not built, it would make every list that fits 22 px higher.
- **K207 (addendum, 2026-12-22, found by the final check)**: taking the stretch from the rows (item 6) shows what the stretched rows had pushed out of sight: Bingo's lobby at 1280 x 630 has its first match card 149 px in sight with its last line cut flat above "More below", because the whole-rows plan sees a card as one row and K206's limit refuses a band as high as the card (BACKLOG 195, open; proposal: the game marks a card's lines `data-sk-row`, the kit's limit stays). The strip-height probe (`limited`, `src/scrollLimit.ts`) releases a column flex parent's basis and a row flex's or grid's alignment, never a column's alignment (it narrows the box and rewraps its text; the first build did and flipped 38 times per role in Bingo's played match, this one 0).
- **K207 (addendum 2, 2026-12-22, owner answers and order)**: Bingo marks its lobby card lines `data-sk-row` (BACKLOG 195, the kit's band rule stays); Cases' blank room under whole rows instead of stretched rows is accepted; Mini Games puts the Mind Games log column into the fitted root (BACKLOG 191); Cases looks at its own account delete-question flip at 390 x 844. And: a fitted screen that is still over at its floor is never cut flat. It scrolls, with "More below" where its content goes on, and every box keeps its rounded bottom edge in sight when scrolled to the end (v0.66.11: a scroller of the game's own inside the box takes the strip and the sign, `src/fitInner.ts`, BACKLOG 196). The game's right column of Seasonal Target's player result being 42 px too tall at the floor is Mini Games' part.
- **K206 — Owner decision of 2026-12-22 for v0.66.10**: where a heading and its first row do not both fit above "More below", the heading stays where it stands and its first row may stand partly under the strip, with no blank band; only where the band the fold would leave is smaller than the first row under the fold does the heading still move below the fold with its row, as before. This replaces the rule that a heading is never cut from its row wherever the two disagree (v0.65.0, v0.65.1's sixth of the view). It is one limit with the whole-rows cut (`bandFits`, `src/wholeRowsPlan.ts`, used by `src/foldHeadings.ts`): smaller than the row and no more than half the view; it applies when a screen is newly shown, and nothing moves after the user scrolls (K204). Reading (measured, and the owner may correct it): Cases' first rows are 90 px high, so "the band is smaller than the first row" kept the bands the decision names (20 to 53 px) and gave Mini Games' waiting screens at 390 x 844 one of 131 px; the goal, no blank band, is read as: a heading the foot shows whole stays (its first row partly under the strip), and only a heading the foot itself cuts moves below the fold with its row, within the one limit of the whole-rows cut (`bandFits`, no more than half the view). The v0.66.9 delivery proof is written into docs/DELIVERY.md in this release.
