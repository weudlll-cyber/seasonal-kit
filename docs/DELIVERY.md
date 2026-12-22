# Delivery

How a game gets the kit, and what was proven on 2026-11-20 before anything else was built.

## How a game pins the kit

```json
"dependencies": {
  "@seasonal/kit": "github:weudlll-cyber/seasonal-kit#vX.Y.Z"
}
```

- `vX.Y.Z` is a tag, the newest in the [CHANGELOG](../CHANGELOG.md). The tag is the version. A game moves only when its own `package.json` names a new tag, with
  the owner's approval (docs/DECISIONS.md K1).
- The repository is public, so no token is needed: not on the PC, not in CI.
- What a game receives is **compiled JavaScript and `.d.ts` files in `dist/`**, plus the CSS
  files, committed at each tag. Nothing is built and no script runs on install.

## The peer ranges (since v0.11.1, DECISIONS K37)

The kit's two peers are optional: `react` (for `@seasonal/kit/react`) and `vite` (the types of
`@seasonal/kit/vite`). A game brings its own; the kit never installs a copy.

- **A peer is a caret range** from the version the kit is tested with: `react` `^19.3.1`,
  `vite` `^8.3.7` (since v0.66.3). A game may run any later minor or patch of the same major.
- **The kit tests with exact versions**: its devDependencies pin one version each, and that
  version must meet the range (tests/renovate.test.ts).
- **Why:** up to v0.11.0 the peers were exact. npm treats a peer that does not match as an
  error, optional or not: a scratch consumer with Vite 8.3.5 could not install `#v0.11.0` with
  npm (`ERESOLVE`, `peerOptional vite@"8.3.4"`, 2026-11-23).
- **A range's floor rises** only in a reviewed change with a CHANGELOG note per game. A new
  major widens the range (`^19.3.1 || ^20.0.0`) until no game is on the old one
  ([RELEASING.md](RELEASING.md)).

## The proof (2026-11-20, tag v0.0.1, commit 07a8484)

A scratch consumer outside every repository had `.npmrc` `ignore-scripts=true` and was installed
with `pnpm install --ignore-scripts`. Its toolchain was the games' own: pnpm 12.14.0,
Vite 8.3.4, Vitest 5.0.5 with jsdom 30.1.3, TypeScript 5.9.3.

| Step                                                       | Result                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                                             | Worked. pnpm resolved the tag to the commit's tarball `https://codeload.github.com/weudlll-cyber/seasonal-kit/tar.gz/07a8484…`. The lockfile holds that URL, `gitHosted: true`, an `integrity` hash and `version: 0.0.1`. No warning and no script prompt.             |
| What landed in `node_modules/@seasonal/kit`                | Only `package.json`, `LICENSE` and the `"files"` folders (`css/`, `dist/`). Sources, tests and configs stay out.                                                                                                                                                       |
| `vite build` importing the CSS and the TS export           | Worked. The CSS was bundled into the page's stylesheet (`:root{--color-spring:#afb84e;…}`) and the TS export into the page's script.                                                                                                                                   |
| `tsc --noEmit` (Bundler resolution, `skipLibCheck: false`) | Worked. The types came from `dist/*.d.ts` through `exports["."].types`.                                                                                                                                                                                                |
| A Vitest test importing the TS export                      | Worked.                                                                                                                                                                                                                                                                |
| A Vitest test reading the CSS with `?raw`                  | Gave `''` under Vitest's default (`test.css: false`, which empties every CSS import). It gave the file's text with `test.css: true`. This is Vitest's behaviour, not the delivery's. A game whose tests read kit CSS turns `test.css` on, or reads the file from disk. |

Install scripts, a `prepare` script or a build on install were **not needed**, so none exists.

## The v0.1.0 entries (2026-11-20, branch `feat/design-basics` before its merge)

The same consumer was installed from the branch with scripts off. It had `base: '/games/consumer/'`
and `themeInit()` in its Vite plugins, `<script src="theme-init.js">` in its head, and imports of
`tokens.css`, `motion.css` and the theme functions.

| Step                        | Result                                                                                                                                                                                                                                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `vite build`                | Worked. `dist/theme-init.js` was written beside `index.html`, unhashed, and the tag kept its relative `src`, so it resolves under the base. Vite prints `<script src="theme-init.js"> … can't be bundled without type="module"`, which is expected: the script must stay classic and unbundled, and the plugin supplies the file. |
| `tsc` over `src/`           | Worked against `dist/index.d.ts`.                                                                                                                                                                                                                                                                                                 |
| `tsc` over `vite.config.ts` | Vite's own `.d.ts` needs `@types/node` and an ES2024+ `lib`, which the scratch consumer lacked. No error came from the kit's `dist/vite.d.ts`. A game types its Vite config in its Node-side tsconfig, which has both.                                                                                                            |
| Vitest                      | Worked.                                                                                                                                                                                                                                                                                                                           |

## The v0.2.0 fonts (2026-11-20, branch `feat/fonts` before its merge)

A new scratch consumer installed the branch with `ignore-scripts=true`. It used Vite 8.3.4, the
default base, and imports of `@seasonal/kit/fonts.css` and `tokens.css`.

| Step                     | Result                                                                                                                                                                                  |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`           | Worked, with no script. `node_modules/@seasonal/kit/fonts/` holds the five woff2 files and the licence note.                                                                            |
| `vite build`             | Worked. Vite resolved each `url('../fonts/….woff2')` from the installed package and emitted all five as hashed assets (`dist/assets/luxora-grotesk-*-<hash>.woff2`, 20.98 to 26.42 kB). |
| The built CSS's `url()`s | All five point at an emitted file (`/assets/luxora-grotesk-*-<hash>.woff2`).                                                                                                            |
| The emitted bytes        | Each emitted file has the sha256 recorded in `fonts/README.md`.                                                                                                                         |

The same consumer then pinned the tag `#v0.2.0`, again with scripts off. The lockfile resolved it to
the merge commit's tarball (`609e93c`). `vite build` emitted the same five assets with the same
content hashes in their names, and every CSS `url()` resolved.

## The v0.3.0 website integration (2026-11-20, the tag itself)

A new scratch consumer outside every repository pinned `#v0.3.0` with `.npmrc`
`ignore-scripts=true` and `pnpm install --ignore-scripts`. Its toolchain was pnpm 12.14.0,
Vite 8.3.4, Vitest 5.0.5 with jsdom 30.1.3, TypeScript 5.9.3 and @types/node 22.20.5. It was
deleted afterwards.

| Step                                                       | Result                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                                             | Worked, with no script. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/0862694…`, `gitHosted: true`, an `integrity` hash, `version: 0.3.0`).                                                                                                                                                                            |
| What landed in `node_modules/@seasonal/kit`                | `package.json`, `LICENSE`, `README.md`, `browser/`, `css/` (now with `call.css`), `dist/` (with `websiteSignIn`, `chatEmbed`, `chatArrivals`, `callView`, `callSlot`, `frameMessages`) and `fonts/`. No source, test or config.                                                                                                                         |
| `vite build`                                               | Worked. The page imported `@seasonal/kit/call.css` and used every new root export. The stylesheet holds every `sk-call-slot` rule, the low window's 267 × 150 included. The script holds the chat and call links (`seasonal-chat-host`, `seasonal-call-host`), the embed address, the login hop and the sign-in guard's key.                            |
| `tsc --noEmit` (Bundler resolution, `skipLibCheck: false`) | Worked against `dist/*.d.ts`.                                                                                                                                                                                                                                                                                                                           |
| A Vitest test (jsdom) importing the new exports            | Worked, 4 tests. They built the sign-in links, refused a header naming `//evil.example`, linked a chat frame (`visible` posted at the page's origin; an `unread` from another origin dropped, the same one from the frame's origin heard), linked a call, counted arrivals, sized the slot (null without a call id), and read the installed `call.css`. |

An entry module's unused exports are dropped from a Vite app build. The first build kept only
what the page called, so the consumer called every export before the bundle was read.

## The v0.4.0 screen building blocks (2026-11-21, the tag itself)

A new scratch consumer outside every repository pinned `#v0.4.0` with `ignore-scripts=true`,
with React 19.3.1 and the games' toolchain (Vite 8.3.4, Vitest 5.0.5 with jsdom 30.1.3,
TypeScript 5.9.3, @testing-library/react 16.3.3). Its page rendered `BackLink`, `ThemeToggle`
and `DockedScreen` with `WebsiteChatFrame` inside, and used every other `@seasonal/kit/react`
export, under `data-sk-game="mini-games"`.

| Step                                                       | Result                                                                                                                                         |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                                             | Worked, with no script. The lockfile resolved the tag to the merge commit's tarball (`a35bc1f`, `version: 0.4.0`).                             |
| `vite build`                                               | Worked: `tokens.css`, `fit.css`, `dock.css`, `shell.css` and `call.css` in the stylesheet, the React parts in the script.                      |
| `tsc --noEmit` (Bundler resolution, `skipLibCheck: false`) | Worked against `dist/react/*.d.ts`.                                                                                                            |
| A Vitest test (jsdom) rendering the page at 390 × 844      | **Failed:** `DockedScreen` read `window.visualViewport.height`, which jsdom does not have. **Fixed in v0.4.1**, whose own proof follows below. |

## The v0.4.1 fix (2026-11-21, the tag itself)

The same consumer pinned `#v0.4.1`, with scripts off. The lockfile resolved it to the merge
commit's tarball (`7791e8a`, `version: 0.4.1`). `vite build` and `tsc` worked, and the Vitest
test passed at 390 × 844. It checked the back link (`/games`), the toggle's name, the frame's
address with the page's theme, the hidden call slot, and the phone bar's "Chat · Ana: gg" with
its count. The consumer was deleted afterwards.

One rule showed itself on the way. A game's own chat room reports arrivals from **inside** the
dock (the `chat` it passes), as Mini Games' room does. Content above the dock gets no arrivals
from `useDockArrivals`.

## The v0.5.0 frames (2026-11-21, the tag itself)

A new scratch consumer pinned `#v0.5.0`, with scripts off and the same toolchain. The lockfile
resolved it to the merge commit's tarball (`929c997`, `version: 0.5.0`). The page put
`StartCard`, then `ResultFrame` (`fitted`), inside `DockedScreen`, and imported `frames.css`,
`dock.css` and `fit.css`.

- `vite build` worked, with both frames' rules in the stylesheet.
- `tsc` worked.
- The Vitest test at 390 × 844 passed. It checked the winter card, "Opens in 3 s", then the
  result's headline at scale 1, and the same chat element through the switch.

The consumer was deleted afterwards.

## The v0.6.0 game bar (2026-11-21, the tag itself)

A new scratch consumer pinned `#v0.6.0`, with scripts off and the same toolchain. The lockfile
resolved it to the merge commit's tarball (`bd5df31`, `version: 0.6.0`). The page used
`GameBar` with `usePanels`, `useFullscreen` and `useFocusMode`, `PhaseStrip`, and `clockText`
from the package root, with `bar.css`, `shell.css` and `fit.css`.

- `vite build` worked.
- `tsc` worked.
- The Vitest test passed. It checked the focus mark on `<html>`, "9:50 left", "Chat2 unread",
  no full-screen toggle in jsdom, "Join · now until 0:30", and the chat panel opening.

The consumer was deleted afterwards.

## The showcase is no delivery

`showcase/`, `playwright.config.ts` and the Playwright dev dependencies (v0.7.0) stay in the
repository. `"files"` leaves them out, so a game receives none of them.

## The v0.7.0 tag (2026-11-21, the tag itself)

A new scratch consumer pinned `#v0.7.0`, with scripts off and the same toolchain. The lockfile
resolved it to the merge commit's tarball (`6b0d9a7`, `version: 0.7.0`).

- **Contents:** the installed package holds `package.json`, `LICENSE`, `README.md`, `browser/`,
  `css/`, `dist/` and `fonts/`; no `showcase/` and no Playwright config.
- **Build and types:** `vite build` and `tsc` worked.
- **Test:** the Vitest test at 390 × 844 found `--sk-visible-height: 600px` on `<html>` and no
  height on the dock's box.

The consumer was deleted afterwards.

## The v0.8.0 server entry (2026-11-21, the tag itself)

A new Node-side scratch consumer pinned `#v0.8.0`, with scripts off, TypeScript 5.9.3 (NodeNext,
`skipLibCheck: false`), Vitest 5.0.5 and @types/node 22.20.5, and no React or Vite. The lockfile
resolved it to the merge commit's tarball (`30ce80a`, `version: 0.8.0`).

- `tsc` worked against `dist/server/*.d.ts`.
- The Vitest file passed: 3 tests, covering these checks:
  - a sign-in decided by peer, secret and headers, with a joined role header refused;
  - `safeNext` refusing `..`, and the login hop's nesting;
  - a TOTP code working once;
  - a hex recovery code matching in upper case;
  - the limiter refusing the second request;
  - `SessionEnds` reporting a listener's error to `onError`.

The consumer was deleted afterwards.

## The v0.9.0 header, dev tools and recovery key (2026-11-22, the tag itself)

A new scratch consumer pinned `#v0.9.0`, with scripts off: React and React DOM 19.3.1,
TypeScript 5.9.3 (NodeNext, `skipLibCheck: false`), Vitest 5.0.5 with jsdom 30.1.3, and
@types/node 22.20.5. The lockfile resolved the tag to the merge commit's tarball (`087e5b0`,
`version: 0.9.0`).

- `tsc` worked against `dist/react`, `dist/react/dev`, `dist/devtools` and `dist/server`.
- Three tests passed:
  - `AppHeader` with an account and `DevSignIn` in its slot rendered "Ana (host)" and the first
    dev marker (jsdom);
  - in Node, `devSignInAccount` named the host, and a hex recovery code keyed with
    `recoveryHash` matched in upper case with spaces and a dash;
  - `@seasonal/kit/header.css` resolved to a shipped file.
- Two things it found, both fixed in v0.9.1 or recorded (docs/AUDIT-2026-11-22.md):
  - in a jsdom test, `recoveryHash` refused a Node `Buffer` as the key, because
    `instanceof Uint8Array` fails across realms. Fixed in v0.9.1 (`types.isUint8Array`);
  - `ThemeToggle`, and so the header, cannot be rendered on a server (`window`). Both games
    render on the client only; recorded.

The consumer was deleted afterwards.

## The v0.9.1 patch (2026-11-22, the tag itself)

A scratch consumer pinned `#v0.9.1`, with scripts off: TypeScript 5.9.3 (NodeNext,
`skipLibCheck: false`) and Vitest 5.0.5 with jsdom 30.1.3. The lockfile resolved it to the merge
commit's tarball (`4d57a7e`, `version: 0.9.1`).

- `tsc` worked with the new `FitGame` type.
- One jsdom test passed: a sign-in route with a tab throws, and a Node `Buffer` key works in
  `recoveryHash` inside jsdom (the realm fix).

The consumer was deleted afterwards.

## The v0.10.0 focus fixes and API cleanup (2026-11-22, the tag itself)

A scratch consumer pinned `#v0.10.0`, with scripts off: React and React DOM 19.3.1, Vite 8.3.4,
TypeScript 5.9.3 (NodeNext, `skipLibCheck: false`), Vitest 5.0.5 with jsdom 30.1.3, and
@types/node 22.20.5. The lockfile resolved the tag to the merge commit's tarball (`36a72cf`,
`version: 0.10.0`).

- `tsc` worked with the new names: `RequestHeaders`, `BackLinkProps`, `DevStubOptions`, and
  `devStubPlugin({ devModule, stub })`. The removed ones failed as the CHANGELOG's migration
  says: `Headers`, the positional `devStubPlugin`, and `'expand'` as a `BarIconName`
  (`@ts-expect-error` on each).
- Four tests passed:
  - the types above, used at run time;
  - `AppHeader` with `signIn.href`: the toggle is the header's last element, and the menu closes
    when the focus leaves it (jsdom);
  - `GameBar` rendered with `time={null}`;
  - `@seasonal/kit/shell.css` resolved to a shipped file with `--sk-focus-ring` and
    `:focus-visible`.

The consumer was deleted afterwards.

## The v0.10.1 noted items (2026-11-22, the tag itself)

A scratch consumer pinned `#v0.10.1`, with scripts off, the same toolchain as for v0.10.0. The
lockfile resolved the tag to the merge commit's tarball (`76bd872`, `version: 0.10.1`).

- `tsc` worked, `useDisclosure`'s `dismiss` included.
- Five tests passed:
  - in Node, with no `window`: `renderToString` of `ThemeToggle` (`data-sk-theme-now="light"`)
    and of `AppHeader` (`data-sk-open="false"`);
  - in Node: `identityFrom` decoded a UTF-8 name ("Jürgen") and a steps header;
  - in jsdom: `ChatDock` with `data-sk-view`, its live region empty at first and then "1 unread
    chat message";
  - `useDisclosure`'s `dismiss` closed the panel;
  - `DevSignIn` closed on a press outside.

The consumer was deleted afterwards.

## The v0.11.0 games' requests, season feed and open rounds (2026-11-23, the tag itself)

A scratch consumer pinned `#v0.11.0`, with scripts off, the same toolchain as for v0.10.0. The
lockfile resolved the tag to the merge commit's tarball (`ab03151`, `version: 0.11.0`).

- `tsc` worked with the new names: `openRoundsPage`, `seasonFeedReader`, `RateRule` as a
  function, `MIN_POINTER_TARGET`, `BarToggle`, `ResultFrame`'s `panel`, `useDockReserve`,
  `OriginChatFrame`.
- Seven tests passed. In Node:
  - `openRoundsPage` kept the good round and left out the one with an `http` join URL;
  - `seasonFeedReader` read the feed through the passed fetch, then kept it on a 503 and named
    the failure;
  - a rate rule given as a function applied its new limit at once;
  - the shipped CSS has the two new floors, the back link's gap and the measured fold.

  In jsdom:
  - a `GameBar` toggle said `aria-pressed` and switched on a click;
  - `ResultFrame` as a panel rendered an `h3` and no `h1`;
  - `useDockReserve` gave 190 px at 1280 × 800;
  - `OriginChatFrame` framed `http://localhost:5380` and nothing for a production origin.

The consumer was deleted afterwards.

## The v0.11.1 peer ranges, with pnpm and with npm (2026-11-23, the tag itself)

Two scratch consumers pinned `#v0.11.1`, both with `ignore-scripts=true`. Their toolchain was
React and React DOM 19.3.1, TypeScript 5.9.3 (NodeNext, `skipLibCheck: false`), Vitest 5.0.5 with
jsdom 31.0.1, and @types/node 22.20.5. Each typechecked a `vite.config.ts` that typed the kit's
`themeInit()` as its own Vite's `Plugin`, and ran the same three tests:

- the installed kit is `0.11.1`, with peers `react` `^19.3.1` and `vite` `^8.3.4`, and the Vite
  in use is the consumer's own;
- `themeInit()` runs under that Vite (`seasonal-kit:theme-init`);
- `renderToString` of `ThemeToggle` with that React; `MIN_POINTER_TARGET` is 24; a
  `RateLimiter` lets one request pass and refuses the next.

| Consumer                 | Install                                                                                                                                                                                          | `tsc`  | Tests    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.4 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/acd011a…`, `gitHosted: true`, an `integrity` hash, `version: 0.11.1`).                                    | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked, with no `ERESOLVE`. `package-lock.json` holds `version: 0.11.1` at `…seasonal-kit.git#acd011a…`; `npm ls` shows the kit's `react` and `vite` deduped to the consumer's 19.3.1 and 8.3.5. | Worked | 3 passed |

Earlier the same day, `#v0.11.0` next to Vite 8.3.5 had failed with npm (`ERESOLVE`,
`peerOptional vite@"8.3.4"`), which is what v0.11.1 fixes. Both consumers were deleted
afterwards.

## The v0.12.0 additions, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.12.0` (merge commit `01dd712`), both with `ignore-scripts=true`.
Their toolchain was React and React DOM 19.3.1, TypeScript 5.9.3 (NodeNext,
`skipLibCheck: false`), Vitest 5.0.5 with jsdom 31.0.1 and @types/node 22.20.5. Each ran `tsc`
and the same four tests:

- the installed kit is `0.12.0` and its `bar.css` has `.sk-back-words`;
- `GameBar` with `back={{ websiteMode: true }}` has the back link first, named "Seasonal
  Entertainment", and a `prefs` button; without the prop there is no back link;
- `useFitScale(…, { afterFonts })` listens to `document.fonts` only when on (`FitOptions` typed
  from the root entry);
- `DockedScreen withoutChat` has no dock, and `useDockSight` in a phone `ChatDock` says `false`
  and then `true` once the sheet is open (`DockSightValue` typed).

| Consumer                 | Install                                                                                                                                                                                                                                                  | `tsc`  | Tests    |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.8 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/01dd712…`, `gitHosted: true`, an `integrity` hash).                                                                                                               | Worked | 4 passed |
| npm 11.19.0, Vite 8.3.5  | Worked, with no `ERESOLVE`. `package-lock.json` holds the kit at `…seasonal-kit.git#01dd712…`; `npm ls` shows its `react` and `vite` deduped to the consumer's 19.3.1 and 8.3.5. 8.3.8 is the newest 8.3.x, so no later patch than the kit's own exists. | Worked | 4 passed |

Both consumers were deleted afterwards.

## The v0.13.0 additions, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.13.0` (merge commit `f93dcf0`), both with `ignore-scripts=true`,
with the toolchain of v0.12.0's proof (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false`, Vitest 5.0.5 with jsdom 31.0.1). Each ran `tsc` and three tests:

- the installed kit is `0.13.0`; its `tokens.css` has the `:where(:root)` text floor default and
  its `call.css` the `sk-call-frame` rule;
- `AppHeader` with `foldBelow={960}` in an 800 px window says `data-sk-folded="true"`;
- a `GameBar` press button calls its handler; `callEmbedUrl(7, 'dark')` is
  `/embed/call/7?theme=dark`; in a phone `DockedScreen` with call id 7 the frame is
  `/embed/call/7?theme=…` with `allow="autoplay; fullscreen"`, a game's `useOpenDockChat()` button
  opens the chat sheet, and the view's `ended` message hides the slot.

| Consumer                 | Install                                                                                                                                                                  | `tsc`  | Tests    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.8 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/f93dcf0…`, `gitHosted: true`).                                                    | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked, with no `ERESOLVE`. `npm ls` shows the kit `0.13.0` at `…seasonal-kit.git#f93dcf0…` with its `vite` deduped to the consumer's 8.3.5 (8.3.8 is the newest 8.3.x). | Worked | 3 passed |

The first run of the pnpm consumer failed one assertion, which was the consumer's own: it
expected `theme=auto` in the frame's address, but the page's shown theme was `light` once the
test had stubbed `matchMedia` (the kit's `useShownTheme`, as for the chat frame). The assertion
now accepts `light` or `auto`; nothing in the kit changed. Both consumers were deleted afterwards.

## The v0.14.0 token prefix, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.14.0` (merge commit `8eb1018`), both with `ignore-scripts=true`,
with the toolchain of the v0.12.0 and v0.13.0 proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false`, Vitest 5.0.5 with jsdom 31.0.1). Each ran `tsc` and four tests:

- the installed kit is `0.14.0`;
- the ten shipped stylesheets (`tokens`, `shell`, `bar`, `dock`, `frames`, `header`, `fit`, `call`,
  `motion`, `fonts`) declare and read only `--sk-…` custom properties, apart from `--fit`;
- the new names are in the installed `tokens.css` (`--sk-color-spring`, `--sk-color-text`,
  `--sk-space-2`, `--sk-hit-target`, `--sk-gutter`), `--color-text` is not declared, and `shell.css`
  and `bar.css` read `var(--sk-color-text)` and `var(--sk-hit-target)`;
- `GameBar` and `ThemeToggle` still render, `MIN_POINTER_TARGET` is 24.

| Consumer                 | Install                                                                                                                                                                  | `tsc`  | Tests    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.8 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/8eb1018…`, `gitHosted: true`, an `integrity` hash).                               | Worked | 4 passed |
| npm 11.19.0, Vite 8.3.5  | Worked, with no `ERESOLVE`. `npm ls` shows the kit `0.14.0` at `…seasonal-kit.git#8eb1018…` with its `vite` deduped to the consumer's 8.3.5 (8.3.8 is the newest 8.3.x). | Worked | 4 passed |

This proof reads the shipped files and renders two components; it does not render a game's own CSS
against the new names, which each game does in its own adoption PR (CHANGELOG [0.14.0], "Migration,
per game"). Both consumers were deleted afterwards.

## The v0.15.0 failure brake and result frame, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.15.0` (merge commit `e6943ad`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false`, Vitest 5.0.5 with jsdom 31.0.1). Each ran `tsc` and five tests in two files:

- **In Node, no DOM** (`@seasonal/kit/server`): `FailureBrake` looks without counting or holding a
  key, brakes at the third failure and not before, keeps another key free, and lifts once the
  failures have aged out of the window; with a bound of two keys a third key is braked while the
  held keys keep their counts; a broken rule throws `RangeError`; `RateLimiter` still works.
- **In jsdom** (`@seasonal/kit/react`): the installed kit is `0.15.0` and its `frames.css` has the
  `[data-sk-reveal='none']` rule; a `ResultFrame` with a reveal has its box and no
  `data-sk-reveal`, one without has `data-sk-reveal="none"` and no reveal box; with `middle` and
  `more` the children are `sk-result-first`, `sk-result-middle`, `sk-result-more` in that order.

| Consumer                 | Install                                                                                                                                                                  | `tsc`  | Tests    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.8 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/e6943ad…`, `gitHosted: true`).                                                    | Worked | 5 passed |
| npm 11.19.0, Vite 8.3.5  | Worked, with no `ERESOLVE`. `npm ls` shows the kit `0.15.0` at `…seasonal-kit.git#e6943ad…` with its `vite` deduped to the consumer's 8.3.5 (8.3.8 is the newest 8.3.x). | Worked | 5 passed |

Both consumers were deleted afterwards.

## The v0.16.0 start card fit option, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.16.0` (merge commit `6801202`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false` and `exactOptionalPropertyTypes`, Vitest 5.0.5 with jsdom 31.0.1). Each ran
`tsc` and three tests in one file, in jsdom (`@seasonal/kit/react`): the installed kit is `0.16.0`;
a `StartCard` without `fit` does not listen for web fonts; with `fit={{ afterFonts: true }}` it
listens once and lets go on unmount.

| Consumer                 | Install                                                                                                   | `tsc`  | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/6801202…`).        | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.16.0` at `…seasonal-kit.git#6801202…` with the consumer's `vite` 8.3.5. | Worked | 3 passed |

Both consumers were deleted afterwards.

## The v0.17.0 phone sheet cap, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.17.0` (merge commit `72ec78d`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false` and `exactOptionalPropertyTypes`, Vitest 5.0.5). Each ran `tsc` and two tests
in one file, in Node: the installed kit is `0.17.0` and `DockedScreen` imports from
`@seasonal/kit/react`; the installed `@seasonal/kit/dock.css` (resolved through the package's
`exports`) has the sheet's `max-height` reading `--sk-visible-height` with `100dvh` as the
fallback, the unchanged `height: min(60dvh, 30rem)`, and the three names the cap shares with the
layout. The consumers read the shipped file; the layout itself is measured in the kit's own
showcase (`showcase/sheet.spec.ts`), which no game's install runs.

| Consumer                 | Install                                                                                                   | `tsc`  | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/72ec78d…`).        | Worked | 2 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.17.0` at `…seasonal-kit.git#72ec78d…` with the consumer's `vite` 8.3.5. | Worked | 2 passed |

Both consumers were deleted afterwards.

## The v0.18.0 result frame fit option, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.18.0` (merge commit `536477e`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false` and `exactOptionalPropertyTypes`, Vitest 5.0.5 with jsdom 31.0.1). Each ran
`tsc` and three tests in one file, in jsdom (`@seasonal/kit/react`): the installed kit is `0.18.0`;
a `fitted` `ResultFrame` without `fit` does not listen for web fonts; with
`fit={{ afterFonts: true }}` it listens once and lets go on unmount.

| Consumer                 | Install                                                                                                   | `tsc`  | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/536477e…`).        | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.18.0` at `…seasonal-kit.git#536477e…` with the consumer's `vite` 8.3.5. | Worked | 3 passed |

Both consumers were deleted afterwards.

## The v0.19.0 step badges in the header, with pnpm and with npm (2026-11-24, the tag itself)

Two scratch consumers pinned `#v0.19.0` (merge commit `19f0208`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false` and `exactOptionalPropertyTypes`, Vitest 5.0.5 with jsdom 31.0.1). Each ran
`tsc` and three tests in one file: the installed kit is `0.19.0`; a `Step[]` typed with
`import type { Step } from '@seasonal/kit/server'` (the type the server entry still exports) is
passed as `account.steps` to `AppHeader` from `@seasonal/kit/react`, and in jsdom the chip draws
the website's icon with its step's name and drops the address on another host; the installed
`dist/stepShape.js` holds no Node API, and the installed `dist/react/AppHeader.js` imports it, not
anything under `/server/`.

| Consumer                 | Install                                                                                                   | `tsc`  | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/19f0208…`).        | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.19.0` at `…seasonal-kit.git#19f0208…` with the consumer's `vite` 8.3.5. | Worked | 3 passed |

Both consumers were deleted afterwards.

## The v0.19.1 clean-up, with pnpm and with npm (2026-11-25, the tag itself)

Two scratch consumers pinned `#v0.19.1` (merge commit `1dd81a6`), both with `ignore-scripts=true`,
with the toolchain of the earlier proofs (React 19.3.1, TypeScript 5.9.3 NodeNext with
`skipLibCheck: false` and `exactOptionalPropertyTypes`, Vitest 5.0.5). Each ran `tsc` and three
tests in one file: the installed kit is `0.19.1`; **every one of the 112 files of the installed
`dist/` has the sha256 of the same file in v0.19.0** (a manifest taken from the v0.19.0 tag's
build before the night's work), so the public API is unchanged by construction; the installed
`css/header.css` has the folded chip's wrapping rule; `AppHeader` and the server entry's `Step`
type still import and compile.

| Consumer                 | Install                                                                                                   | `tsc`  | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/1dd81a6…`).        | Worked | 3 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.19.1` at `…seasonal-kit.git#1dd81a6…` with the consumer's `vite` 8.3.5. | Worked | 3 passed |

Both consumers were deleted afterwards.

## The v0.20.0 `sideEffects` field and a consumer's bundle, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.20.0` (merge commit `61022ec`), both with `ignore-scripts=true`
(React 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5, **Vite 8.3.5 building the consumer**). Each
has a one-file entry that imports three of the kit's stylesheets (`tokens.css`, `header.css`,
`bar.css`) and one value (`MIN_POINTER_TARGET`), ran `tsc`, `vite build` and four tests on what the
build wrote:

- the installed package is `0.20.0` and says `"sideEffects": ["**/*.css"]`;
- **the bundle keeps the CSS**: the built stylesheet holds `--sk-color-spring`, `.sk-header-chip`
  and `.sk-bar-button`, though no JavaScript names any of them;
- **and drops the JavaScript that was not used**: the built script (0.69 kB) has no `watchFit`,
  `seasonFeedReader` or `linkFrame`;
- the installed `CallFrame.js` carries `strict-origin` and `GameBar.js` carries `aria-controls`.

| Consumer                 | Install                                                                                                   | `tsc`  | Build | Tests    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ------ | ----- | -------- |
| pnpm 12.14.0, Vite 8.3.5 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/61022ec…`).        | Worked | Built | 4 passed |
| npm 11.19.0, Vite 8.3.5  | Worked. `npm ls` shows the kit `0.20.0` at `…seasonal-kit.git#61022ec…` with the consumer's `vite` 8.3.5. | Worked | Built | 4 passed |

Both consumers were deleted afterwards.

## The v0.21.0 server parts and the shipped backup script, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.21.0` (merge commit `f8ae818`), both with `ignore-scripts=true`
(React 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5, `@types/node` 22.20.5), ran `tsc` and five
tests on the installed package:

- it is `0.21.0`, `ops/backup.sh`, `pull-backups.sh` and `pull-backups.ps1` are in it and `ops/test/`
  is not;
- **`ops/backup.sh` is sourced from the installed package** (`SK_BACKUP_SOURCE_ONLY=1 source … && usage`)
  and prints its help text (`backup`, `restore`, `drill`); run as a script, `help` prints "Usage:
  ops/backup.sh";
- `guardedFetch()` refuses `http://` and an IPv4-mapped loopback written `[::ffff:7f00:1]`, and
  `isPublicAddress` judges `::ffff:10.0.0.1` private;
- `sessionCookie` gives `__Host-x_session` and a `Max-Age` of 604800 for 7 days; `writeCheck` refuses a
  write naming neither `Origin` nor `Sec-Fetch-Site`; `securityHeaderSet` has `script-src 'self'` and no
  HSTS; `readiness` answers 200 and `HEALTH_PATHS.ready` is `/readyz`.

| Consumer     | Install                                                                                            | `tsc`  | Tests    |
| ------------ | -------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/f8ae818…`). | Worked | 5 passed |
| npm 11.19.0  | Worked. `npm ls` shows the kit `0.21.0` at `…seasonal-kit.git#f8ae818…`.                           | Worked | 5 passed |

CI on the merge commit `f8ae818`: `CI` and `CodeQL` passed. The backup script's behaviour on a real
PostgreSQL is proved by CI's `ops` job (and on the pull request), not by this proof, which shows only
that the installed file is whole and runs. The first run of the consumer's tests failed on its own
mistakes (it resolved `package.json`, which `exports` does not name, and matched a help text the
script does not print); the consumer was corrected, not the package. The two scratch folders were
left in the session's scratch directory, outside every repository: deleting them was refused by the
session's permission mode.

## The v0.22.0 phone layout fixes, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.22.0` (merge commit `2e8ed41`), both with `ignore-scripts=true`
(React and React DOM 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5), ran `tsc` and four tests on
the installed package:

- it is `0.22.0`;
- the installed `css/header.css` has the folded brand's `flex: 1 1 0; min-width: min-content` and
  `css/shell.css` the back link's `white-space: normal` on a phone;
- the installed `css/bar.css` has the bar's own padding (the gutter token, the smallest spacing on a
  phone, half of it at 400 px and under) and the wrapping facts;
- **a `StartCard` rendered from the installed package without `opensIn` has no countdown**, and with
  `opensIn={0}` shows "Opens in 0 s".

| Consumer     | Install                                                                                            | `tsc`  | Tests    |
| ------------ | -------------------------------------------------------------------------------------------------- | ------ | -------- |
| pnpm 12.14.0 | Worked. The lockfile resolved the tag to the merge commit's tarball (`codeload…/tar.gz/2e8ed41…`). | Worked | 4 passed |
| npm 11.19.0  | Worked. `npm ls` shows the kit `0.22.0` at `…seasonal-kit.git#2e8ed41…`.                           | Worked | 4 passed |

CI on the merge commit `2e8ed41`: `CI` passed. The layout itself is proved in the browser by
`showcase/cases.spec.ts` (60 tests, in the pull request's `showcase` job), not by this proof, which
shows that the files a game installs carry the change. The two scratch folders were left in the
session's scratch directory, outside every repository: deleting them was refused by the session's
permission mode.

## The v0.23.0 testing entry, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.23.0` (merge commit `6900866`), both with `ignore-scripts=true`
(React 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5, Vite 8.3.8, `@playwright/test` 1.64.1, the
oldest a game pins), ran `tsc` and three tests on the installed package:

- it is `0.23.0`, exports `./testing`, and names `@playwright/test` an optional peer;
- the guards find a fixed colour and a 10 px text in a game folder, and `findLowContrast` passes the
  installed `tokens.css`;
- **a game's bundle carries nothing of the testing entry**: a Vite build of an entry that imports the
  kit's value, React and CSS entries holds the start card and none of the testing code's strings.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.14.0 | Worked  | Worked | 3 passed |
| npm 11.19.0  | Worked  | Worked | 3 passed |

CI on the merge commit `6900866`: `CI` and `CodeQL` passed. The sweep's behaviour in a browser is
proved by `showcase/testing.spec.ts` in CI, not here. The scratch folders are left in the session's
scratch directory, outside every repository.

## The v0.24.0 client parts, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.24.0` (merge commit `84998cd`), both with `ignore-scripts=true`
(React and React DOM 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5), ran `tsc` and four tests on
the installed package:

- it is `0.24.0`, exports `./steps.css`, and its `header.css` brings it along;
- `StepBadges` draws the website's own icon, named by the step, and nothing for another address;
- `clockOffset` measures an offset and gives null without a sample; a `StartCard` with an
  unmeasured `opensAt` shows no countdown;
- `createApiClient` throws one `ApiError` with the status and the server's code.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.14.0 | Worked  | Worked | 4 passed |
| npm 11.19.0  | Worked  | Worked | 4 passed |

CI on the merge commit `84998cd`: `CI` and `CodeQL` passed. The scratch folders are left in the
session's scratch directory, outside every repository.

## The v0.25.0 operations scripts and load helpers, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.25.0` (merge commit `5927474`), both with `ignore-scripts=true`
(TypeScript 5.9.3 NodeNext, Vitest 5.0.5), ran `tsc` and four tests on the installed package:

- it is `0.25.0` and ships `ops/lib/backup-core.sh`, `backup-restore.sh` and `website-route.sh`;
- **`ops/backup.sh` finds its libraries from the installed package** (through pnpm's link too): it
  prints its help, and sourced it defines `do_restore` and `prune_backups`;
- the route library, sourced from the package, writes an nginx route with the game's sign-in
  location and upstream;
- `latencies`, `inBatches` and `watchServer` work from `@seasonal/kit/testing`.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.14.0 | Worked  | Worked | 4 passed |
| npm 11.19.0  | Worked  | Worked | 4 passed |

CI on the merge commit `5927474`: `CI` and `CodeQL` passed; the drill and the route file in the real
nginx and Caddy are in CI's `ops` job. The scratch folders are left in the session's scratch
directory, outside every repository.

## The v0.26.0 website stand-in and the database URL, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.26.0` (merge commit `0e94fef`), both with `ignore-scripts=true`
(TypeScript 5.9.3 NodeNext, Vitest 5.0.5), ran `tsc` and three tests on the installed package:

- it is `0.26.0`;
- **the stand-in website, from the package, signs a member in through its proxy**: the app gets the
  identity the kit's `identityFrom` reads and the game's secret, and the season feed passes
  `parseSeasonFeed`;
- the installed `ops/backup.sh` splits a database URL: the address without the password, the
  decoded password in `PGPASSWORD`.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.14.0 | Worked  | Worked | 3 passed |
| npm 11.19.0  | Worked  | Worked | 3 passed |

CI on the merge commit `0e94fef`: `CI` and `CodeQL` passed. The scratch folders are left in the
session's scratch directory, outside every repository.

## The v0.27.0 fix release, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.27.0` (merge commit `b51e7ba`), both with `ignore-scripts=true`
(React and React DOM 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5), ran `tsc` and five tests on
the installed package:

- it is `0.27.0`;
- `guardedFetch({ localOrigins })` reaches the named local origin and refuses another address;
- the named cross-origin write passes on its path only, the headers carry the new directives and the
  frame address with its path, and the plain-http cookie takes the base path;
- the installed docked screen has its named Tab stop, and `bar.css` reads `--sk-bar-gutter`;
- `print-units`, called through `node_modules/@seasonal/kit`, writes that path, not one in `.pnpm`.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.21.0 | Worked  | Worked | 5 passed |
| npm 11.19.0  | Worked  | Worked | 5 passed |

CI on the merge commit `b51e7ba`: `CI` and `CodeQL` passed. The scratch folders are left in the
session's scratch directory, outside every repository.

## The v0.28.0 season icons and operator address, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers pinned `#v0.28.0` (merge commit `c864703`), both with `ignore-scripts=true`
(React and React DOM 19.3.1, TypeScript 5.9.3 NodeNext, Vitest 5.0.5, Vite 8.3.8), ran `tsc` and
four tests on the installed package:

- it is `0.28.0`;
- the winter icon is the recorded bytes, and `SeasonIcon` names it "Winter";
- **a Vite build of `seasons.css` and one file imported by its package path carries all four
  icons**;
- `header.css` gives the brand link its 44 px box, and the installed `ops/lib/operator.sh` stops
  without a terminal, naming the file and the key.

| Consumer     | Install | `tsc`  | Tests    |
| ------------ | ------- | ------ | -------- |
| pnpm 12.14.0 | Worked  | Worked | 4 passed |
| npm 11.19.0  | Worked  | Worked | 4 passed |

CI on the merge commit `c864703`: `CI` and `CodeQL` passed. The scratch folders are left in the
session's scratch directory, outside every repository.

## The v0.29.0 to v0.32.0 ops releases, with pnpm and with npm (2026-11-26, the tags themselves)

For each tag two scratch consumers, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#<tag>` and ran that release's check on the installed files:

| Tag     | Merge     | What ran on the installed package                                                                    |
| ------- | --------- | ---------------------------------------------------------------------------------------------------- |
| v0.29.0 | `3b64ec7` | a game command on the shipped `ops/lib/admin.sh` prints the usage with `uninstall` and exits 2       |
| v0.30.0 | `f3829d2` | `sk_host_baseline website` from the shipped library says it changes nothing                          |
| v0.31.0 | `c5b24d5` | `findWeakContainers` from `@seasonal/kit/testing` names the three settings a bare service lacks      |
| v0.32.0 | `0016e86` | `grantAppRole` is exported; `sk_db_roles_apply` fills the shipped SQL with the names (sent to `cat`) |

All eight installs and checks passed. `CI` and `CodeQL` passed on each merge commit. The scratch
folders are left in the session's scratch directory, outside every repository.

## v0.33.0, with pnpm and with npm (2026-11-26, the tag itself)

Scratch consumers outside every repository, with `ignore-scripts=true`, installed `#v0.33.0`
(merge `4261eb9`):

- one with pnpm and one with npm typechecked and ran three tests on the installed files: the failure
  brake's `reserve` and live rule, the dense result and the header's controls group rendered, and
  the two new stylesheets and the restore shipped;
- one with pnpm and one with npm ran the shipped backup script's secret check: it refuses a
  differing secret, names the secrets without a folder and writes nothing.

All four passed, and `CI` and `CodeQL` passed on the merge commit. The scratch folders are left in
the session's scratch directory.

## v0.34.0, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.34.0` (merge `7c1e97f`), typechecked and ran three tests on
the installed files: the new stylesheets, the two shipped ops files, the primary "Sign in" and the
one-colour season icon; the client's `retry`, a local frame path and a token mix in the contrast
guard; the website stand-in's refusal of the proxy secret. Both passed. The scratch folders are
left in the session's scratch directory.

## v0.35.0, with pnpm and with npm (2026-11-26, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.35.0` (merge `8324170`), typechecked and ran three tests on
the installed files: `findPrivacyGaps` on a filled and an unfilled list, the stand-in's 64 px step
icon, and the shipped `ops/lib/image.sh` and route comments. Both passed. The scratch folders are
left in the session's scratch directory.

The release image workflow was proven on the throw-away tag `sk-test-image-1` (commit `431063f`),
before its `build-args` input was added; the scan workflow was proven again after that change.

## v0.36.0, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.36.0` (merge `4f342ce`), typechecked (the exported `Attempt`
type included) and ran four tests on the installed files: `axeFinder`'s `exclude`, the stand-in with
`keepAliveMs`, and the shipped large-text styles, `.sk-dense-list` and ops files. Both passed. The
scratch folders are left in the session's scratch directory.

## v0.37.0, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.37.0` (merge `f3d005a`), typechecked and ran three tests on
the installed files: the shared call's address and React exports, the stand-in's
`/embed/call/shared`, and the dock's `onSharedCall`. Both passed. The scratch folders are left in
the session's scratch directory.

## v0.38.0, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.38.0` (merge `a21ffe4`), typechecked (the type
`VisibleFloor` included) and ran two tests on the installed files: a failing `setup` as a finding
and a floor no look checks, and the shipped `wholeItems`. Both passed. The scratch folders are
left in the session's scratch directory.

## v0.39.0, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.39.0` (merge `cd25b4f`), typechecked (the types `Allowed` and
`IntendedOverlap` included) and ran two tests on the installed files: the new exports and the
refusal of an overlap without a decision number, and the shipped ops files, docked screen and dense
list's stylesheet. Both passed. The scratch folders are left in the session's scratch directory.

## The release image's commit check (2026-11-27)

The throw-away tag `sk-test-image-20261127` (commit `908afa5`) released the test image, signed
keyless, in run [46013416967](https://github.com/weudlll-cyber/seasonal-kit/actions/runs/46013416967).
With cosign 3.1.6 as `sk_cosign_install` installs it, `sk_image_verify` passed it with the
release's commit and refused it with another ("was not built from commit …"), with the default
signer and for another repository; the unsigned base image was refused; the SBOM's attestation
verified. The run deleted the test package; the tag was deleted on origin and locally.

## v0.39.1, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.39.1` (merge `29c0f01`), typechecked and ran two tests on the
installed files: `settle` throwing what still moves, and the shipped overflow check, one wait and
usage words. Both passed. The scratch folders are left in the session's scratch directory.

## v0.40.0, with pnpm and with npm (2026-11-27, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.40.0` (merge `23f10b9`), typechecked and ran three tests on
the installed files: the command `sk-preview --help` from each manager's `node_modules/.bin`,
`settle` with declared motion, and the shipped floor and hook code. Both passed (on Windows). The
scratch folders are left in the session's scratch directory.

## v0.41.0, with pnpm and with npm (2026-11-28, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.41.0` (merge `a360957`), typechecked and ran three tests on
the installed files: the 100 px call slot and strip, the four scale floors of 0.6, the five window
sizes with `edges` and `first`, and the shipped probe code. Both passed (on Windows). The scratch
folders are left in the session's scratch directory.

## v0.42.0, with pnpm and with npm (2026-11-30, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.42.0` (merge `7fcf838`), typechecked and ran three tests on
the installed files: the one set of floors in px and rem, a declaration refused without a decision
number, and the shipped fit, probe and sweep code. Both passed (on Windows). The scratch folders are
left in the session's scratch directory.

## v0.42.1, with pnpm and with npm (2026-11-30, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.42.1` (merge `ada705c`), typechecked and ran three tests on
the installed files: the fixed 44 px target floor beside the floors that follow the root font, the
theme toggle's least size, and the version. Both passed (on Windows). The scratch folders are left
in the session's scratch directory.

## v0.43.0, with pnpm and with npm (2026-11-30, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.43.0` (merge `cee15b6`), typechecked and ran three tests on
the installed files: the open sheet's least height, the sweep's axe leaving out a finding under
the sheet, and the new fields with the version. Both passed (on Windows). The scratch folders are
left in the session's scratch directory.

## v0.44.0, with pnpm and with npm (2026-12-01, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.44.0` (merge `0280ee0`), typechecked and ran three tests on
the installed files: the compact brand's rule, the big button's 64 px and the version; the probe's
`partlySeen`; and that the probe puts it into the page. Both passed (on Windows). The scratch
folders were deleted.

## v0.44.1, with pnpm and with npm (2026-12-01, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.44.1` (merge `3925e31`), typechecked and ran two tests on
the installed files: the version, and that the testing entry loads (the release changes documents
only, which the package does not ship). Both passed (on Windows). The scratch folders were deleted.

## v0.45.0, with pnpm and with npm (2026-12-01, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.45.0` (merge `7e2bca9`), typechecked and ran three tests on
the installed files: the version; `ops/pull-backups.ps1` is shipped with `-KeyFile`, `-LocalDir`,
`-Keep` and `-LogFile`, and its Pester file is not; and the testing entry loads. Both passed (on
Windows). The scratch folders were deleted.

## v0.46.0, with pnpm and with npm (2026-12-01, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.46.0` (merge `e67075f`), typechecked and ran two tests on
the installed files: the version; and `startPreview` from `@seasonal/kit/testing` with two
members: the switch page names both, each has an address, the account feed answers empty. Both
passed (on Windows). The scratch folders were deleted.

## v0.47.0, with pnpm and with npm (2026-12-02, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts=true`, installed `#v0.47.0` (merge `a0ac542`), typechecked and ran three tests on
the installed files: the version, `@seasonal/kit/scroll-box.css` and the result's container query;
`ScrollBox`, `useScrollHint` and `sharedSetup` from the entries; and that `renovate.json` is not in
the package. Both passed (on Windows). The scratch folders were deleted.

## v0.48.0, with pnpm and with npm (2026-12-02, the tag itself)

Two scratch consumers outside every repository, one with pnpm and one with npm, with
`ignore-scripts`, installed `#v0.48.0` (merge `3fc948c`) and read the installed files: the version,
`.sk-back-link-bar` in `css/shell.css` and not the game bar's link rule in `css/bar.css`, the
modifier in `dist/react/BackLink.js`, `ops/lib/image.sh` present, and neither `scripts/` nor
`.github/` in the package. Both passed (on Windows). The release's ops bundle was downloaded over
https from its asset URL and has the checksum of the one built on the tag
(`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`). The scratch folders under
`/tmp` (`skp`, `tmp.FVwHBn7qcK`) could not be deleted by the session (the delete was refused) and
are left for the owner.

## v0.49.1, with pnpm and with npm (2026-12-03, the tag itself)

Two scratch consumers, one with pnpm and one with npm, with `ignore-scripts`, installed `#v0.49.1`
(merge `f4c459d`) and read the installed files: the version, the proof rule in `css/frames.css`,
the scaled tokens in `css/fit.css`, `scripts/ops-bundle.sh` and `ops/lib/image.sh` present,
`DEFAULT_MEMBERS` in `dist/testing/index.js`, and no `.github/` in the package. Both passed (on
Windows). The installed script, run from each consumer, built the bundle with the checksum of the
release asset (`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`), which is also
the value of the v0.48.0 to v0.49.0 assets. The scratch consumers were made in the session's own
scratch folder this time, not under `/tmp`.

## v0.49.2, with npm (2026-12-03, the tag itself)

One scratch consumer in the session's scratch folder, with npm and `--ignore-scripts`, installed
`#v0.49.2` (merge `f4ece42`) and read the installed files: version 0.49.2, the one-column rule in
`css/frames.css` and the placings box in `dist/react/ResultFrame.js`. It passed (on Windows). Only
npm this time: the change is CSS and one component, with no new file in the package. The release
asset's checksum is again `69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`.

## v0.49.3, with npm (2026-12-03, the tag itself)

One scratch consumer in the session's scratch folder, with npm and `--ignore-scripts`, installed
`#v0.49.3` (merge `88ce8bc`) and read the installed files: version 0.49.3, the placings' floor and
`min-height: min-content` in `css/frames.css`, and the sideways check in
`dist/react/useScrollTabStop.js`. It passed (on Windows). Only npm: CSS and one hook, no new file in
the package. The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`.

## v0.50.0, with npm (2026-12-03, the tag itself)

One scratch consumer in the session's scratch folder, with npm and `--ignore-scripts`, installed
`#v0.50.0` (merge `1f714a0`) and read the installed files: `mayJoinTestRound` in
`dist/server/index.js`, `TestBadge` in `dist/react/index.js`, `sk-test-badge` in
`css/components.css` and "Preview Tester" in `dist/testing/preview.js`. It passed (on Windows).
Only npm: the change is additive, with no new file outside the folders the package already ships.
The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`.

## v0.50.1, with npm (2026-12-03, the tag itself)

One scratch consumer in the session's scratch folder, with npm and `--ignore-scripts`, installed
`#v0.50.1` (merge `5bfe10c`) and read the installed files: `--sk-places-min` in `css/frames.css` and
in `dist/react/usePlacingsFloor.js`, and `rowsFloor` in `dist/testing/sweepResult.js`. It passed
(on Windows). Only npm: CSS, one hook and the sweep's code, in folders the package already ships.
The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`.

## v0.51.0, with npm (2026-12-03, the tag itself)

One scratch consumer in the session's scratch folder, with npm and `--ignore-scripts`, installed
`#v0.51.0` (merge `ee0121d`) and read the installed files: the `sk-compare` bin in `package.json`,
`captureScreens` in `dist/testing/index.js`, and ran the installed `dist/testing/compareCli.js
--clean` on a game that has no comparison ("nothing to delete"). It passed (on Windows). Only npm:
the new files are in `dist/`, which the package already ships. A real run of `sk-compare` on a
small repository of the session's own (a plain clone, two captures, one changed screen of two) was
cleaned by `sk-compare --clean`, which deleted the folder and `SeasonalCompare` itself. The release
asset's checksum is again `69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`.

## v0.52.0, with pnpm and npm (2026-12-04, the tag itself)

Two scratch consumers in the session's scratch folder, one with pnpm and one with npm, both with
`--ignore-scripts`, installed `#v0.52.0` (merge `495c5be`) and ran a script against the installed
`dist/`: `parseSeasonFeed` keeps the feed's `testersOnly`, `testersOnlyFromSeason` says `true` for
`race`, `false` for `bingo` and for no feed, `testersOnlyWatcher` and `startWebsiteStandIn` are
exported. Both passed (on Windows) and were deleted afterwards. The release asset's checksum is
again `69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not
change.

## v0.52.1, with pnpm and npm (2026-12-04, the tag itself)

Two scratch consumers in the session's scratch folder, one with pnpm and one with npm, both with
`--ignore-scripts`, installed `#v0.52.1` (merge `5b5bda1`) and ran a script against the installed
`dist/`: `mappedRoles` leaves `tester` out by default and adds it for `{ tester: true }`,
`captureScreens` is exported and the fixed instant is in `dist/testing/compareCapture.js`,
`useResultBox`, `ancestorStop` and `compareBase` are in `dist/`, and `css/frames.css` has
`--sk-result-box`. Both passed (on Windows) and were deleted afterwards. The release asset's
checksum is again `69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops
bundle did not change.

## v0.53.0, with pnpm and npm (2026-12-05, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm and one with npm, both with
`--ignore-scripts`, installed `#v0.53.0` (merge `4c39e68`) and ran a script against the installed
package: `dist/react/scrollingMark.js`, `dist/testing/compareScript.js`,
`dist/testing/compareIdle.js`, `dist/testing/compareReal.js`, `dist/testing/standInSwitch.js` and
`css/scrollbars.css` are all there. Both passed (on Windows). The release asset's checksum is
again `69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not
change.

## v0.54.0, with pnpm and npm (2026-12-06, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm and one with npm, both with
`--ignore-scripts`, installed `#v0.54.0` (merge `bfcede7`) and ran a script against the installed
package: `dist/dockStrip.js`, `dist/testing/sweepShard.js`, `css/frames-frameless.css` and
`css/scroll-box.css` are there; `clampStrip` keeps 60, 150 and 400 as 100, 150 and 190; `shardUnits`
answers part 2 of 3 with every third unit; `css/dock.css` clamps `--sk-dock-low-height` to 100 to
190 px; `css/frames.css` brings the frameless rules; `ResultFrame` has `data-sk-frame`;
`css/scroll-box.css` has the fade; the stand-in's frames follow the colour scheme. Both passed (on
Windows). The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not change.

## v0.55.0, with pnpm and npm (2026-12-06, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm and one with npm, both with
`--ignore-scripts`, installed `#v0.55.0` (merge `8fe9c4c`) and ran a script against the installed
package: `css/ball.css`, `css/plain.css`, `dist/react/Ball.js` and `dist/react/Ball.d.ts` are there;
the version is 0.55.0; `exports` names `./ball.css` and `./plain.css`; the React entry exports
`Ball`; `css/components.css` has `.sk-panel--bare`; the ball's size tokens, the dense plain list and
the caption are in the CSS. Both passed (on Windows). The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not change.

## v0.56.0, with pnpm and npm (2026-12-07, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.56.0` (merge `b8eff0f`) with React 19.3.1 and Vite 8.4.1 (no later patch
than the kit's own exists; npm reported no `ERESOLVE`) and ran a script against the installed package: the
version is 0.56.0; `dist/testing/sweepShard.js` counts the units across calls (one call per unit, part 2 of 3
gets only the second unit, SC-N35); `css/plain.css` keeps the prose lists' disc, circle and decimal markers.
Both passed (on Windows) and were deleted afterwards. The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not change.

## v0.57.0, with pnpm and npm (2026-12-07, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.57.0` (merge `1b8f4a0`) with React 19.3.1 and Vite 8.4.1 (no later patch
than the kit's own exists; npm reported no `ERESOLVE`) and ran a script against the installed package: the
version is 0.57.0; `@seasonal/kit` exports `figureCode`, `parseFigure`, `randomFigure`, `figureSvg` and the
catalogue, with their `.d.ts`; `randomFigure('1')` and `randomFigure('3')` give the pinned codes
`110d39702362002d00m` and `112c0a7031981109000`; "Olive" is `#b09a62`; `figureSvg` draws the `wheelchair` group;
`parseFigure('<script>')` is `undefined`; `@seasonal/kit/react` exports `Figure`; the server's `identityFrom`
keeps a valid `x-acting-user-figure` as `figure` and signs a member with an invalid one in without it. Both passed
(on Windows) and were deleted afterwards. The release asset's checksum is again
`69701f77ede947ac8abf251d75068841908654f351726e5e27a36b4d8f753dc8`: the ops bundle did not change.

## v0.58.0, the collected game wishes and findings (2026-12-09, the tag itself)

Recorded afterwards, from its night sheet ([NIGHT-2026-12-09.md](NIGHT-2026-12-09.md)): the release was merged as
`b74b633` (PR #159) and carried eleven pieces (K157 to K166): `sk-compare` refusing a run with no spec file and
deleting only marker folders; the fit growing to a ceiling of 1.5 (`grow: false`, `FIT_FLOORS` exported, K158);
`--sk-dock-strip-height` at every desktop height (K159); the chat's `{type:'view'}` message (K160); the stand-in's
`X-Acting-User-Figure` (K161); `BackToCall`'s `callLabel` (K162); the probe under zoom (K163); the cheer pose and
`data-sk-view` on `<html>` (K164); the nightly static analysis (K165); and the ops fixes (K166). The night's
sheet recorded no install proof of the tag itself (it ended at "merge, tag and delivery: report"), so none is
claimed here for v0.58.0 alone: its ceiling (`FIT_FLOORS` with `ceiling` 1.5) and its exports were checked in
the installed package by the next two deliveries below, on top of it, with pnpm and with npm.

## v0.59.0, with pnpm and npm (2026-12-09, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm 12.14.0 and one with npm, both with
`ignore-scripts=true`, installed `#v0.59.0` (merge `927cde9`) with React 19.3.1 and Vite 8.4.1 and ran a script
against the installed package: the version is 0.59.0; `readView(1280, 720, 16).view` is `desktop`, at a root
font of 32 it is `phone` with the marks `data-sk-under-640`, `data-sk-low-strip` and `data-sk-low-sheet`;
`SWITCH_REM.phoneWidth` is 56.25; `dist/viewMarks.d.ts` declares `readView`; `css/shell.css` has no media query
on a width, height or orientation and `css/bar.css` switches on `html[data-sk-view='phone']`; `useDockView` is
a function of `@seasonal/kit/react` (`useViewMarks` is not exported). Both passed (on Windows) and were
deleted afterwards. A TypeScript typecheck in the consumers was not run (an import-and-assert script only).

## v0.60.0, with pnpm and npm (2026-12-09, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.60.0` (merge `4b6eadf`) with React 19.3.1, Vite 8.4.1, TypeScript 5.9.3,
`@types/react` 19.3.3, `@playwright/test` 1.65.2 and `@types/node` 22.20.7 (npm reported no `ERESOLVE`) and ran a
script against the installed package: the version is 0.60.0; `FIT_FLOORS['mini-games']` has the ceiling 1.5 and the
scale 0.6; `@seasonal/kit/testing` exports `probe`, whose `probe.js` and `probe.d.ts` have `fitScrolls`;
`dist/fitPage`, `fitScroll` and `scrollMore` exist as `.js` and `.d.ts`; `fitMeasure.js` has `ROUNDING_PX = 1`;
`fit.js` has `markFit` and `watchView`, and `viewMarks.js` a `ResizeObserver`; `css/fit.css` has
`[data-sk-fit='scroll']`, `--sk-bar-scale` and `@import './scroll-box.css'`, and `css/bar.css` `--sk-bar-scale`. A
`tsc` typecheck of `Probe['fitScrolls']` and `FIT_FLOORS` passed in both. Both passed (on Windows) and were deleted
afterwards. The release asset's checksum is unchanged: the ops bundle did not change. CI (run 48427121288, 5 min
7 s) and CodeQL (48427120980) were green on the merge commit.

## v0.60.1, with pnpm and npm (2026-12-10, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.60.1` (merge `508cbb8`) with React 19.3.1, Vite 8.4.1, TypeScript 5.9.3,
`@types/react` 19.3.3, `@types/node` 22.20.7 and `@playwright/test` 1.65.2 (npm reported no `ERESOLVE`) and ran a
script against the installed package: the version is 0.60.1; `FIT_FLOORS['mini-games']` has the ceiling 1.5;
`@seasonal/kit/react` exports `AppHeader`; `dist/react/useHeaderFold.js` sets `--sk-bar-scale` and
`dist/fitPage.js` announces `sk-fit-page`; `css/header.css` and `css/header-account.css` grow by
`var(--sk-bar-scale, 1)` and keep `min-height: var(--sk-hit-target)`; `css/fit.css` has `--sk-bar-scale`. A `tsc`
typecheck of `Probe['fitScrolls']` and `FIT_FLOORS` passed in both. Both passed (on Windows) and were deleted
afterwards. The release asset's checksum is unchanged (`69701f77…3dc8`): the ops bundle did not change. CI and
CodeQL were green on the merge commit.

## v0.60.2, with pnpm and npm (2026-12-10, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.60.2` (merge `1f0c8b3`) with React 19.3.1, Vite 8.4.1, TypeScript 5.9.3,
`@types/react` 19.3.3, `@types/node` 22.20.7 and `@playwright/test` 1.65.2 (npm reported no `ERESOLVE`) and ran a
script against the installed package: the version is 0.60.2; `FIT_FLOORS['mini-games']` has the ceiling 1.5;
`dist/fitSettle` and `dist/fitFollow` exist as `.js` and `.d.ts`; `fitSettle.js` has the grid (`GRID = 0.01`),
`fitFollow.js` the bound (`MAX_OWN = 3`), `fit.js` imports `settle` from `fitSettle` and uses `follow`;
`fitMeasure.js` has the natural-height measure (`UNSTRETCH`, `FLUSH_PX`); `testing/probeText.js` reads
`--sk-bar-scale`; `testing/compareCapture.js` has the owner's two windows at `scale: 1.5` (1279 x 663 among
them) and `testing/screens.d.ts` declares `Size.scale`; `css/header.css` and `css/fit.css` keep
`--sk-bar-scale`. A `tsc` typecheck of `Probe['fitScrolls']` and `FIT_FLOORS` passed in both. Both passed (on
Windows) and were deleted afterwards. The release asset's checksum is unchanged (`69701f77…3dc8`): the ops bundle
did not change. CI (run 48524759108) and CodeQL (48524758951) were green on the merge commit.

## v0.60.3, with pnpm and npm (2026-12-11, the tag itself)

Two scratch consumers in the system's temp folder, one with pnpm 12.14.0 and one with npm, both with
`ignore-scripts=true`, installed `#v0.60.3` (merge `5b31c3e`) with React 19.3.1, TypeScript 5.9.3,
`@types/react` 19.3.3, `@types/node` 22.20.7 and `@playwright/test` 1.65.2 (npm: no `ERESOLVE`, 0
vulnerabilities) and ran a script against the installed package: the version is 0.60.3; `dist/fitGrow.js` and
`.d.ts`, `dist/testing/probeFixed.js` and `dist/testing/sweepLines.js` exist; `dist/fitMeasure.js` has the
collapsed-box flag; `dist/testing/probe.d.ts` declares `collapsedFits`, `fixedOverlaps` and `moving`;
`css/fit.css` has `data-sk-fit-grow`. A `tsc` typecheck of `Probe['collapsedFits']`, `Probe['fixedOverlaps']` and
`Probe['moving']`, imported from `@seasonal/kit/testing`, passed in both. Both passed (on Windows) and were
deleted afterwards. The release asset's checksum is unchanged (`69701f77…3dc8`): the ops bundle did not change.
CI (run 48782542052) and CodeQL (48782541971) were green on the merge commit.

## The v0.60.4 sign (2026-12-12, branch `fix/scroll-more-resize`, K170): what each game changes and finds

The kit was run against the three games on the branch, as scratch clones that are never pushed (the games' own repositories are read-only from here), with the capture's probe after every screen of the compare scripts: Cases 70 screens at seven sizes, Bingo 147 screens at seven sizes, Mini Games 176 screens at four sizes. The sizes of Cases and Bingo are 320x568, 390x844, 1024x600, 1280x720, 1280x630 at 150 %, 1279x663 at 150 % and 1920x950; those of Mini Games are 1920x950, 390x844, 1280x630 at 150 % and 1279x663 at 150 %. A second run with the "More below" watcher swapped for a no-op counts the ResizeObserver loop notices the watcher is not part of.

| Game       | `signOverlaps`                                                          | `signJumps` | `signWords` | Loop notices, watcher on / off                                                                           |
| ---------- | ----------------------------------------------------------------------- | ----------- | ----------- | -------------------------------------------------------------------------------------------------------- |
| Cases      | 0                                                                       | 0           | 0           | 11 / 11 at 320x568, 4 / 4 at 1024x600, 0 / 0 elsewhere                                                   |
| Bingo      | 0                                                                       | 0           | 0           | 0 / 2 at 320x568, 0 / 0 elsewhere                                                                        |
| Mini Games | 0 at 1920x950, 1280x630, 1279x663; 18 at 390x844 (Mini's layout, below) | 0           | 0           | 3 / 4 at 1920x950, 17 / 14 at 390x844, 2 / 2 at 1280x630, 0 / 0 at 1279x663 (176 screens: 22 on, 20 off) |

### What a game changes

- **Every game:** delete `--sk-scroll-fade` where it is set; it is gone.
- **Seasonal Cases:** delete `--sk-scroll-fade` in `apps/web/src/shell/shell.css:206`. Nothing else.
- **Seasonal Bingo Royale:** `apps/web/src/shell/dock.css:67-71` draws no strip outside the dock:
  `:root:not(:has(.sk-docked)) .sk-scroll-box { --sk-scroll-fade-height: 0px; }`. `useWholeRows.ts:20-41` and
  `e2e/acceptance/noScroll.ts:207` still read `--sk-scroll-fade-height` and keep working.
- **Seasonal Mini Games:** delete `--sk-scroll-fade` in `apps/web/src/round/roomResult.css:49`,
  `games/guess-the-number/web/studioLists.css:29`, `games/mind-games/web/resultScene.css:65`,
  `packages/ui/src/roomPanel.css:20` and `packages/ui/src/scene/sceneFrame.css:150`; in
  `apps/web/src/round/roomResultSide.css:148` replace `bottom: var(--sk-scroll-fade-height, 0px)` with `bottom: 0`
  (the strip is the box's own border now); in `packages/ui/src/scene/sceneFrame.css:151` the rank box's floor
  counts the strip: `+ var(--sk-scroll-fade-height)`, because the box was `content-box` in effect.

### Findings for the games (not the kit's, not worked around)

- **Cases, ResizeObserver loop notices that remain with the watcher off:** `src/stage/usePlaqueFit.ts:94`,
  `src/stage/useArenaLayout.ts:255` and `src/shell/useShellHeight.ts:30`, at 320x568 and 1024x600 on the stage screens.
- **Bingo:** `live-host-console` at 320x568 observes its own size (a notice with the watcher on and off alike). At
  1024x600 to 1280x630 to 1279x663, a held spectator's rank list is scrolling after the resize (413 px of content in
  380 px) and fresh it is not (421 px in 421 px): `apps/web/src/components/Standings.tsx:110-135`
  (`useOwnRowOutOfView`) pins the own row, the pin takes 39 px from the list and stays. It is identical with the sign
  forced off, so it is not the kit's. The kit's marks match the page's layout in both cases.
- **Mini Games, at 390x844** (`.smg-scene-rank-box`): the players and chat panels lie over the box's strip
  (`[players-panel]`, `[chat-input]`, `[chat-panel]` "Send"), and the scene clips the box (`sceneFrame.css:43` and
  `:86`) by 5 px at the bottom, so its strip is partly out of view; the kit then draws no words, as decided. The
  loop notices of the screens trace to the game's own observers: `packages/ui/src/RoomPanel.tsx:37`,
  `src/scene/SceneFrame.tsx:135`, `src/chat/ChatRoom.tsx:193`, `guess-the-number/web/useRowsFloor.ts:47`,
  `src/round/useComposition.ts:63`, `seasonal-target/web/measure.ts:38`; none of them is the sign's watcher.
- **Mini Games, the watcher's share:** three screens at 390x844 (`guess-the-number round`, `guess-the-number round, chat`, `bomb-defusal round, players`) have one notice more with the watcher on, one screen at 1920x950 (`seasonal-target result`) has one fewer; earlier runs of the same set on the branch read 10 and 16 on, 14 and 15 off at 390x844. The rows are the rank box: when its strip comes on, the game's own observers above re-measure it inside their observer's delivery. Accepted for this release by the owner as a finding for Mini Games (K170): 17 against 14 at 390x844 and 22 against 20 over the 176 screens, within the run-to-run spread of 10 to 16 on and 14 to 15 off, and every traced notice names a Mini observer (the six files above, with their lines). Mini's observers must write sizes outside the observer's delivery (in a frame), as the kit's watcher does.
- **The kit's fit observer** (`src/fit.ts:144`) still shows notices with the watcher off: BACKLOG 154.

## The v0.60.5 strip (2026-12-12, branch `fix/strip-height`, K170): what each game changes and finds

The strip is 1.375rem (22 px at a 16 px root) instead of 2.25rem. Measured on Mini Games (`fix/scene-faults` 7923ccb)
and Bingo (`fix/kit-0.57.1` 8f0f15b), once, with the kit's tarball of v0.60.4 CSS against v0.60.5 CSS. A cell reads
"whole rows with the 2.25rem strip → whole rows with the 1.375rem strip of all rows in the box"; "(cut)" is a row that
crosses the visible bottom. Page scroll is 0 px everywhere a fit root exists. The fit scale is the same in both runs
(the games' floors are px, not the strip), so one scale per screen is given.

- **The kit probe** on every screen with a scroll box, at 1920 x 950, 390 x 844, 1280 x 630 and 1279 x 663 (@1.5):
  `signOverlaps` 0, `signJumps` 0, `signWords` 0 on Mini Games (44 screens a size) and on Bingo (22 a size).
- **Bingo.** Its result-page override (`--sk-scroll-fade-height: 0px` outside the dock, `dock.css:67-72`) is no longer
  needed for rows, and it removes it so the hint shows. With the override taken out, the player's final placement at
  1280 x 630 shows 8 of 13 whole rows with the new strip (7 of 13 with the old; the strip is 24 px at the fit scale
  1.34). Measured on this head: 8, not the 9 of the earlier note, which was on another head (`b3e113e`, scale 1.28).
- **Mini Games.** "Next round" stays at 0 of 9 whole rows in every option and now: the cause is Mini's layout
  (`roomResultSide.css:44-70`), a finding for Mini. Mini pins its own row at the top edge (BACKLOG 157 until the kit
  has a slot). The Match standings box, with its sticky own row, drops from 4 to 3 whole rows at 1024 x 600 in Guess,
  Safecracker and Bomb although its box gained 14 px: the sticky row covers the last row, a count that moves with it
  (Mini's `resultOwn.css:126`).
- **Cases.** Nothing to change.

| box                                               | 1279x663@1.5                           | 1280x630@1.5                           | 1024x600@1.5                           |
| ------------------------------------------------- | -------------------------------------- | -------------------------------------- | -------------------------------------- |
| guess-the-number, Placings                        | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 1 (cut) of 3                 |
| guess-the-number, Closest to winning              | 2 (cut) → 2 (cut) of 8                 | 2 (cut) → 2 (cut) of 8                 | 2 (cut) → 2 (cut) of 8                 |
| guess-the-number, Next round                      | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 |
| guess-the-number, Match standings and team result | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 3 (cut) of 12                |
| safecracker, Placings                             | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 1 (cut) of 3                 |
| safecracker, Closest to winning                   | 4 (cut) → 4 (cut) of 8                 | 4 (cut) → 4 (cut) of 8                 | 2 (cut) → 2 (cut) of 8                 |
| safecracker, Next round                           | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 |
| safecracker, Match standings and team result      | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 3 (cut) of 12                |
| bomb-defusal, Placings                            | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 2 (cut) of 3                 | 1 (cut) → 1 (cut) of 3                 |
| bomb-defusal, Closest to winning                  | 4 (cut) → 4 (cut) of 8                 | 4 (cut) → 4 (cut) of 8                 | 2 (cut) → 2 (cut) of 8                 |
| bomb-defusal, Next round                          | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 | 0 (cut) → 0 (cut) of 9                 |
| bomb-defusal, Match standings and team result     | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 4 (cut) of 12                | 4 (cut) → 3 (cut) of 12                |
| seasonal-target, Placings                         | all (no scroll) → all (no scroll) of 3 | all (no scroll) → all (no scroll) of 3 | all (no scroll) → all (no scroll) of 3 |
| seasonal-target, Closest to winning               | 4 → 4 (cut) of 9                       | 3 (cut) → 4 (cut) of 9                 | 3 (cut) → 4 (cut) of 9                 |
| seasonal-target, Next round                       | 2 (cut) → 3 (cut) of 10                | 2 → 3 (cut) of 10                      | 2 → 3 of 10                            |
| seasonal-target, Match standings and team result  | 2 (cut) → 2 (cut) of 12                | 2 (cut) → 2 (cut) of 12                | 2 (cut) → 2 (cut) of 12                |
| mind-games, Standings                             | 0 (cut) → 2 (cut) of 3                 | all (no scroll) → all (no scroll) of 3 | 0 → 0 (cut) of 3                       |
| mind-games, Pre-picks                             | 1 (cut) → 1 (cut) of 9                 | 1 (cut) → 1 (cut) of 9                 | 1 (cut) → 2 (cut) of 9                 |
| guess-the-number, fit scale                       | 0.99                                   | 0.86                                   | 0.73                                   |
| safecracker, fit scale                            | 0.93                                   | 0.81                                   | 0.69                                   |
| bomb-defusal, fit scale                           | 0.9                                    | 0.78                                   | 0.67                                   |
| seasonal-target, fit scale                        | 0.76                                   | 0.7                                    | 0.64                                   |
| mind-games, fit scale                             | 1.09                                   | 1.05                                   | 0.75                                   |

| box                                 | 1279x663@1.5                            | 1280x630@1.5                            | 1024x600@1.5                            |
| ----------------------------------- | --------------------------------------- | --------------------------------------- | --------------------------------------- |
| quicktest-royale-result, Standings  | all (no scroll) → all (no scroll) of 15 | all (no scroll) → all (no scroll) of 15 | all (no scroll) → all (no scroll) of 15 |
| live-player-result, Final placement | all (no scroll) → all (no scroll) of 13 | 7 → 8 of 13                             | all (no scroll) → all (no scroll) of 13 |
| quicktest-royale-result, fit scale  |                                         |                                         |                                         |
| live-player-result, fit scale       | 0.99                                    | 1.34                                    | 0.6                                     |

## The v0.60.6 tools and the strip variable (2026-12-12, branch `fix/tools-and-strip-var`): what each game changes and finds

- **Cases.** It replaces its mirrored strip formula with `var(--sk-scroll-fade-height)`, now on `:root`. It captures its ceremony
  with `advanceClockMs` on that compare entry, so the picture shows its end. The words are absent while
  `data-sk-edge="cut"`: measure the box's bottom border.
- **Bingo** (`fix/kit-0.57.1` 4399db7, probe on the kit of this release). The watched-card heads with an ellipsis and
  the drum's spokes are no findings: at 1920 x 950 and 390 x 844 (16 px) every screen came back with none. At 32 px the
  header menu still reports 3 sign findings at 390 x 844 and 3 at 320 x 568: the open menu lies over the docked box's
  strip (BACKLOG 164, a probe rule, not the menu's CSS).
- **A finding for Bingo, intermittent.** `website-player-royale` at 1280 x 630 @ 1.5: the fitted arena once cut the
  "Whole match log (1)" link (`div.wide-links`, `apps/web/src/game/WideArena.tsx:247`, `widePanels.css:146`). Seen in one
  run on this release's kit; not seen in one run of the same screen on v0.60.5 nor in a second on this release's kit. The
  probe change cannot produce it (an HTML element is measured as before), and Bingo's own note records it as "44 px over
  once" when the link arrives (`apps/web/src/game/fitSignature.ts:10-11`).
- **Mini Games.** Nothing to change; not run for this release.
- **The variable on `:root`, read in the games' code.** Every place that reads it sits on a scroll box itself (Bingo
  `playerPills.css:20` and `useWholeRows.ts:21-29`, Mini Games `sceneFrame.css:152`), where the value is the same, so no
  floor changes; Cases reads its own formula. One thing differs: a value a game sets on a container now reaches the boxes
  inside it (before, the box's own declaration won). No game sets one at the heads named here.

## What this means for the kit

- `dist/` is committed and must equal a fresh `pnpm build`; CI fails otherwise
  (`.github/workflows/ci.yml`, job `verify`).
- `package.json` `"files"` decides what a game receives: `browser/`, `css/` and `dist/` since
  v0.1.0, and `fonts/` since v0.2.0 (`css/call.css` since v0.3.0 is in `css/`). A new folder that
  a game needs goes in there.
  Two pairs of folders must ship together: `css/fonts.css` points at `../fonts/`, and
  `dist/vite.js` reads `../browser/theme-init.js` from the installed package.
- `exports` names every entry. Types come first, so TypeScript finds the `.d.ts`.
- A game's lockfile pins the commit, not just the tag. A tag moved after the fact would not reach
  a game unnoticed: the integrity hash would no longer match. Tags are never moved
  (docs/RELEASING.md).

## v0.60.4, with pnpm and npm (2026-12-12, the tag itself)

Recorded with v0.61.0. Two scratch consumers, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.60.4` (merge `ec3fdd6`) with React 19.3.1, Vite 8.4.1, TypeScript 5.9.3,
`@types/react` 19.3.3, `@types/node` 22.20.7 and `@playwright/test` 1.65.2 (npm: no `ERESOLVE`) and ran a script
against the installed package: the version is 0.60.4; `dist/testing/probeSign.js` and `.d.ts` exist;
`dist/scrollMore.js` writes the edge mark; `css/scroll-box.css` draws the strip as the box's border with
`box-sizing: border-box` and shows the words by `data-sk-edge`; the probe declares `signWords`. A `tsc` typecheck of
`Probe['signWords']`, `signOverlaps` and `signJumps` passed in both. Both passed (on Windows) and were deleted
afterwards. CI (run 48935941357) was green on the merge commit.

## v0.60.6, with pnpm and npm (2026-12-12, the tag itself)

Recorded with v0.61.0. Two scratch consumers, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed `#v0.60.6` (merge `3ee61a1`) with the same peers and tools (npm: no `ERESOLVE`) and
ran a script against the installed package: the version is 0.60.6; `css/scroll-box.css` has
`--sk-scroll-fade-height` on `:root`; `dist/testing/sweep.d.ts` declares `advanceClockMs`;
`dist/testing/compareCapture.js` moves the clock (`instantAfter`); `dist/testing/probeRules.js` has
`endsInEllipsis`. A `tsc` typecheck of `SweepScreen['advanceClockMs']` passed in both. Both passed (on Windows) and
were deleted afterwards. CI (run 49021891752) and CodeQL (49021891699) were green on the merge commit.

## v0.61.0 sk-play (2026-12-12, K171, K172): what each game provides

Nothing changes in a game's screens. To use the played match, each game (HANDBOOK "The played match" has the code):

| Game                  | Demo match with the hard cases, and its button on the test server                               | Play script (`e2e/play.spec.ts`, `pnpm play`)              | Nightly call (`play.yml@v0.61.0`)            |
| --------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------- |
| Seasonal Bingo Royale | about 30 players, longest names, own row last, full feed; `data-sk-motion` on the drum and ball | host, player, player out, spectator; lobby to final result | its own cron minute; its database in `start` |
| Seasonal Mini Games   | the same, for a game night with several rounds; `data-sk-motion` on each round's moving part    | the same                                                   | its own cron minute                          |
| Seasonal Cases        | the same, with many owned cases (24); `data-sk-motion` on the case opening                      | the same                                                   | its own cron minute                          |
| Seasonal Party        | when it adopts the kit                                                                          |                                                            |                                              |

## v0.62.0 whole rows (2026-12-13, branch `feat/whole-rows`, K173): what each game changes

A scrolling list box takes `wholeRows` (`ScrollBox`) or `useWholeRows(ref)` (a game's own box), from
`@seasonal/kit/react`; nothing else changes and no CSS is needed. Line numbers: the branch each game is adopting
on (Mini Games `fix/scene-faults`, Bingo `fix/kit-0.57.1`, Cases `kit/v0.44-adoption`), read 2026-12-13.

**Mini Games**

| Box                                                         | Where                                       | Change                                      |
| ----------------------------------------------------------- | ------------------------------------------- | ------------------------------------------- |
| Every result panel, the waiting area, Mind Games' pre-picks | `packages/ui/src/RoomPanel.tsx:23`, `:49`   | import `useWholeRows`; `useWholeRows(body)` |
| The scene's ranking                                         | `packages/ui/src/scene/SceneRanking.tsx:86` | `wholeRows`                                 |
| "Just in"                                                   | `games/guess-the-number/web/JustIn.tsx:53`  | `wholeRows`                                 |
| The round log                                               | `apps/web/src/round/RoundLog.tsx:174`       | `wholeRows`                                 |

Removed: nothing. `useRowsFloor` (the floor of two rows of "Just in") and `useOwnPin` stay.

Found in the played match (kit 857c12e, 2026-12-13; Mini's own layout, not the helper; a picture number names
a picture of that run's pages; lengths are CSS px):

- **Result cards end on the frame's edge** (`mini/img/0061.jpg`, `0029.jpg`; Guess The Number result, 1280 x 630
  and 1279 x 663 at 150 %). "Placings", "Closest to winning" and "Match standings" have no air below them and
  are cut at the foot. Measured with the helper running and with its writes blocked from page load: identical in
  all 16 list boxes (host and player, both windows).

  | Window     | Frame `.round-result--room` height, padding top / bottom, content | Card heights      | Card past the frame | Card padding under the strip, of it visible |
  | ---------- | ----------------------------------------------------------------- | ----------------- | ------------------- | ------------------------------------------- |
  | 1280 x 630 | 395.4, 6.9 / 0, 397                                               | 204.8, 204.8, 156 | 1.3                 | 5.2, 3.9                                    |
  | 1279 x 663 | 428.4, 7.9 / 0, 429                                               | 215.2, 215.2, 156 | 1.0                 | 5.9, 4.9                                    |

  Cause: the frame's bottom padding is 0 (`apps/web/src/round/roomResult.css:186`); the lists' row is at its least
  height `--room-floor` (`:253-256`), so head, stage, gaps and that floor are taller than the frame, which clips
  (`overflow-y: auto`, `:189`; `roomResultFit.css:28` leaves 2 px under the room). Why the kit's fit keeps that
  scale was not looked into. To change: give the frame a bottom padding and let the rows fit into what is left.

- **A large empty area above "More below"** in a result's "Next round" and in the lobby's player figures: the
  helper is right (no row is cut), the figure rows are too tall for their box
  (`apps/web/src/match/WaitingArea.tsx:213`, `waiting.css:25`, `:72`). To change: a smaller figure size for figure
  rows in small boxes, with a stated stop point (a smallest size), so the box shows whole rows without a large gap.
- **A ranking row under the docked call strip** (`mini/img/0030.jpg`; Guess The Number round, 390 x 844): the
  row is cut by the strip.

**Bingo**

| Box                    | Where                                                          | Change                                                     |
| ---------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- |
| Standings              | `apps/web/src/components/Standings.tsx:38-39`, `:66`           | import `useWholeRows` from the kit, not `./useWholeRows`   |
| Waiting players        | `apps/web/src/components/PlayerPills.tsx:15-19`                | the same                                                   |
| Lobby                  | `apps/web/src/game/LobbyScroll.tsx:15-18`                      | the same                                                   |
| Final placement        | `apps/web/src/components/FinalPlacement.tsx:40`, `:97`, `:100` | the hook and its import go; `wholeRows` on the `ScrollBox` |
| The match log sheet    | `apps/web/src/components/MatchLogLink.tsx:82`                  | `wholeRows`                                                |
| Group and divider rows | `apps/web/src/components/RankRow.tsx:110`                      | `data-sk-row="head"`                                       |

Removed: `apps/web/src/components/useWholeRows.ts`.

To check in Bingo's adoption run, against v0.61.0: two player pictures at "Next round in 8 s"
(`bingo/img/0616.jpg`, `0698.jpg`, 2026-12-13) show the four watched cards overlapping. The helper does not
work on the cards, and the planner did not find it in the pictures looked at.

**Cases**

| Box                    | Where                                          | Change      |
| ---------------------- | ---------------------------------------------- | ----------- |
| The registration board | `apps/web/src/board/RegistrationBoard.tsx:184` | `wholeRows` |
| The lobby's shows      | `apps/web/src/screens/Lobby.tsx:58`            | `wholeRows` |

Removed: nothing.

Found in the played journeys (not the helper): on the winners screen at 1280 x 630 at 150 %
(`cases/img/0033.jpg`, 2026-12-13) the case grid and the prize list are cut at the bottom. Cases' own layout
(its SC-N57 canvas work).

## v0.62.1 the probe's cost (2026-12-13, branch `fix/probe-cost-findings`): what a game does

Nothing: the testing entry only. A play script passes what the game's sweep declares (`declared`); Bingo's and Mini
Games' own scripts already do. BACKLOG 169's numbers (Bingo 444 findings, 255 `textSizes`) came from the kit's
v0.62.0 proof script, which did not: with Bingo's own script the released v0.62.0 reports 478 findings in the
three day windows, 0 `textSizes`, 154 at 1280 x 630 @ 1.5.

**The showcase page** (453 elements; released and new pass in turn on the same page, median of 9):

| Window          | Released, held at once | New, held at once | New, whole pass | Findings  |
| --------------- | ---------------------- | ----------------- | --------------- | --------- |
| 1280 x 630 @1.5 | 349 ms                 | 56 ms             | 113 ms          | identical |
| 1279 x 663 @1.5 | 131 ms                 | 25 ms             | 52 ms           | identical |
| 390 x 844       | 100 ms                 | 14 ms             | 39 ms           | identical |

**Bingo's demo match** at 1280 x 630 @ 1.5 (its own script; each look ran both passes on the same page, 364
looks, the machine about 90 % busy with other sessions):

| Pass                   | Median | 90th percentile | Worst   |
| ---------------------- | ------ | --------------- | ------- |
| Released, held at once | 772 ms | 1274 ms         | 2254 ms |
| New, longest slice     | 50 ms  | 99 ms           | 2293 ms |
| New, whole pass        | 197 ms | 312 ms          | 2486 ms |

The new code's report of that run has 150 findings, 0 `textSizes`. **The goal of under 50 ms is met in the median
only** under that load: 184 of 364 passes had a slice over it, the largest checks being the text sizes, `clippedFits`
and the cut texts; the worst was one `signOverlaps` of 2.3 s. Two passes run back to back disturb each other (the
first scrolls Bingo's lists, and the next can catch their rows moving: twice the small targets and overlaps); with
released, unsliced and sliced passes rotated on 324 looks, released found 130 of the two and sliced 128.

## v0.63.0 open defects (2026-12-13, branch `fix/v0.63.0`, K175, K176): what each game changes

**Every game.** No code change is needed to take it. Two things behave differently:

- `playMatch` compares each run with the one before and **throws where a finding is NEW**, after it has written
  its reports (K175). A play spec that catches every error as "the match did not run" shows the message
  instead. `SK_PLAY_OUT` keeps a folder `history/` between runs.
- A scroll box's least height (one row above its strip) applies only where the game gives the box no
  `min-height` of its own, or 0. A game's own floor stands.

**Bingo: check the 11 NEW findings of the release gate in the adoption run** (rule of 2026-12-13). They are on
the standings while rows reorder (9 of them marked "only while moving"), likely seen now because the probe no
longer scrolls the lists; that is not proven. Bingo compares its adoption run with its own previous run. If they
are only the reorder animation, Bingo says so; if not, it is a finding of Bingo's or of the kit.

**Cases: choosing the strip height before a plan** (its finding of 2026-12-13, BACKLOG 116 there). The kit
already allows it, with no new API: [HANDBOOK.md](HANDBOOK.md#choosing-the-strip-height-before-a-plan-since-v0580-stated-in-v0630).
Line numbers: `kit/v0.44-adoption` 3639cdc, read 2026-12-13.

| What                                       | Where                                          | Change                                                                               |
| ------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| The room with the strip at its full height | `apps/web/src/stage/useArenaLayout.ts:100`     | `scroller.offsetHeight - (CHAT_FULL - dockStripHeight(window.innerHeight, shell))`   |
| The game's own count of what the chat gave | `apps/web/src/stage/stageMarks.ts:30`, `:34`   | `chatGiven` and `data-chat-give` go; `giveChat` writes or removes the property alone |
| The one write and the plan                 | `apps/web/src/stage/useArenaLayout.ts:261`     | stays: written in the same task as the plan, outside any observer's delivery         |
| The look after the write                   | `apps/web/src/stage/useArenaLayout.ts:279-280` | stays: it reads the same room, its key is equal and nothing is planned               |

Not proven: that this look is a source of Cases' "ResizeObserver loop" notices. The kit removed one source of
its own in this release (BACKLOG 154); Cases' demo show counted 2 notices on v0.62.1 and 0 on the branch (one
run of each).

**The release gate** (K172, K175): on scratch clones of Bingo (`fix/kit-0.57.1` 0f592fb), Mini Games
(`fix/scene-faults` 01de984) and Cases (`kit/v0.44-adoption` 3639cdc), each game's own demo match, all roles, at
1280 x 630 @ 1.5, 1279 x 663 @ 1.5 and 390 x 844, once on v0.62.1 and once on the branch (on Windows).

| Game                       | NEW | GONE | STAYED | Loop notices | Longest slice over 50 ms: passes, worst     |
| -------------------------- | --: | ---: | -----: | ------------ | ------------------------------------------- |
| Bingo                      |  11 |   13 |     57 | 0 to 0       | 286 of 540, 717 ms to 10 of 456, 172 ms     |
| Mini Games, the five games |   5 |   51 |    343 | 5 to 0       | 1040 of 1944, 7291 ms to 59 of 1992, 327 ms |
| Cases                      |   0 |    0 |     33 | 2 to 0       | 97 of 180, 1278 ms to 6 of 180, 681 ms      |

The NEW findings, by cause:

- **Mini Games, 5** (Mind Games, the next-round panel scrolls in the reveal): not from the branch. Replayed and
  measured on both kits, the panel holds 147 px in 48 px on v0.62.1 and in 46-48 px on the branch at 1279 x 663 in
  the same state; its pre-picks are meant to scroll (their O221). The released gate run did not look then.
- **Bingo, 11**, all on the standings while the list reorders: rows over each other or a small link in a sliding
  row (9), and the list's scrollbar at 390 x 844 only while rows move (2). The same kinds are in the released run
  for other rows and windows (the list's scrollbar 8 times, on desktop). Two runs do not draw the same match, and
  no same-state pair was taken for these.

GONE are the probe's scrolled "sign" looks (Mini Games, 38), Bingo's "Start next round now" clipped in the host
console and its arena's right column, and rows of the lists.

**Fit scales.** Cases: the same in every window. Mini Games: the result screen settles 0.01 to 0.02 lower
(BACKLOG 170; 1279 x 663: 0.88 to 0.87, 0.96 to 0.95, 1 is the highest on both; 1280 x 630: 0.82 to 0.80), and
the round stage at 1279 x 663 passed 0.6 in the released run only; every other fitted screen took the same values.
Bingo: the arena and the host console took different values in the two runs (arena 0.66-1.16 against
0.66-1.25 at 1279 x 663, 0.66-1.29 against 0.60-1.25 at 1280 x 630), with no box over in any of them; the states
differ, so they are not compared.

## v0.64.6 for the games (2026-12-17, K192)

Adopt it in place of v0.64.5.

- **The chat sheet on a phone** no longer leaves its measuring styles behind under `style-src 'self'`
  (the website's chat was one line high). Nothing to change in a game.
- **A kit button that holds elements** (`.sk-btn` with element children: an icon, spans) is laid out
  as a wrapping row with centred items (`css/components.css`, since v0.64.4). A game's own button that
  sets only `display: inline-flex` picks this up (Mini Games' Bomb wire buttons did). To keep its own
  layout, the game names what it relies on (`flex-direction`, `flex-wrap`, `align-items`,
  `align-content`) in a rule of two classes, e.g. `.sk-btn.wire { flex-direction: column; flex-wrap:
nowrap; }`, which wins whatever order the files are imported in.
- **A bar button that is also `.sk-btn`** keeps the bar's padding (none on a phone). A game's rule
  that restored it can go.
- **The played match** (`play.yml@v0.64.6`) takes `env`, one `name=value` a line: a game sets its
  variables there, e.g. its image registry (`SBR_REGISTRY=mirror.gcr.io/` in Bingo, which puts the value
  straight in front of an image name, so it needs the trailing slash; a game that writes the slash itself
  sets `mirror.gcr.io`), and takes the setting out of its test server.
- **sk-play's report** reads `report.css` beside `index.html`: copy both where a report is copied.

**Delivery proof** (before the merge, commit `f06a0f3`): a pnpm and an npm consumer installed the
pushed commit (0.64.6), found the CSSOM restore, the bar button's padding rule and `report.css`, imported
the testing entry and typechecked. `play.yml` with `env: SBR_REGISTRY=mirror.gcr.io` ran the variable's
value into its command and refused `SK_PLAY_SET` (run 49932515482).

## v0.64.5 for the games (2026-12-16, K190)

The games adopt **v0.64.5 in place of v0.64.4**. `"seasonalKit"`, `buildStamp` and `--port` stay as below. It can
alter a phone's result screen and the scale a screen opens at; the changes for a game:

- **The fit after loading**: a screen that reached its floor while loading now grows again (a regression of
  v0.64.4, seen on Bingo's spectator). Nothing to change.
- **Docker Hub** (K191): the reusable scan and release image pull through `mirror.gcr.io` by themselves. A
  game's own workflows and compose files name the mirror instead of Docker Hub
  (`mirror.gcr.io/library/postgres:<tag>`, the same digest).

- **Result frames on a phone**: where the whole reveal would push the first three placings out of the first
  view, the placings stand before the reveal (`data-sk-reveal-whole="after"`). A game spec that expects the
  reveal above the placings there is changed. A game that lays out `.sk-result-first` with its own
  `grid-template-areas` follows that order where the mark says `after`.
- **Mini Games** removes its rule `.match-docked > .sk-docked { min-height: 0 }` (K190): the docked screen
  then grows for the dock.

**The proof of the release** (2026-12-16, branch commit `7db8b28` of #187, before the merge): a pnpm and an npm
consumer each installed `github:weudlll-cyber/seasonal-kit#7db8b28` with `ignore-scripts` (React 19.3.1,
TypeScript 5.9.3 NodeNext, strict). Both typechecked a file that draws a `decorative` `Figure`; both installs
say 0.64.5 and hold the `data-sk-reveal-whole='after'` rule and the floor that is not remembered.

In place of a played match (K182): from scratch clones in Chromium, the results of Mini Games' five games and of
Cases were opened at 1280 x 630 and 1279 x 663 (150 %) and 390 x 844, and on a 390 x 844 phone the end of a
Bingo royale match. On each phone result with a placing table the first three stand in view without scrolling.
Only Cases draws the kit's result frame with a reveal. Bingo's website spectator of a running royale round (its
branch at `556892d`) was loaded three times at 1280 x 630 and at 1279 x 663: 1.07 and 1.18 at every load (0.6
with v0.64.4), the same as after a window change.

## v0.64.4 for the games (2026-12-16, K188, K189)

The games adopt **v0.64.4 in place of v0.64.3**. `"seasonalKit"`, `buildStamp` and `--port` stay as below. It can
alter screens; the changes for a game:

- **Header at large fits**: the app header follows the screen's scale up to `--sk-bar-cap`; a rule that read
  its inline `--sk-bar-scale` reads nothing now.
- **Result frames**: `data-sk-floors-over` is `data-sk-reveal-whole`. A game rule or spec that names the old
  attribute renames it.
- **Whole rows**: a cut box is lower by its cut. `--sk-scroll-sign-lift` is gone; a game rule that set or read
  it is removed. A list row is a `li` or `tr`; a block that is none and is more than half the box is never cut.
- **Open phone chat sheet**: it takes the room its body needs; on a short phone without that room it lies over
  the screen (`data-sk-sheet-over`); where a box around the screen would cut it off, it is fixed to the window
  (`='fixed'`). A game spec that expects a fixed sheet height there is changed. A game rule that sets `min-height: 0` on `.sk-docked` keeps the screen from growing for the
  dock (Mini Games, `.match-docked > .sk-docked`): the sheet then lies over sooner.
- **Buttons**: a `.sk-btn` that holds elements is a flex row with its gap.
- **`Figure`** takes `decorative` without `name` and `size`.
- **Probe**: an open kit menu, popover or sheet is no finding; a game's own declaration for one is removed.

**The proof of the release** (2026-12-16, merge commit `fcc6415` of #185, after the merge): a pnpm and an npm
consumer each installed `github:weudlll-cyber/seasonal-kit#fcc6415` with `ignore-scripts` (React 19.3.1,
TypeScript 5.9.3 NodeNext, strict). Both typechecked a file that draws a `decorative` `Figure` without `name`
and `size`; both installs say 0.64.4 and hold `dist/sheetLeast.js` and the `data-sk-sheet-over='fixed'` rule.

In place of a played match (K182): the touched screens of Bingo, Mini Games and Cases were opened from scratch
clones at 1280 x 630 and 1279 x 663 (150 %) and 390 x 844 in Chromium, and the faults seen only at another size
or in another browser once at their own.

## v0.64.3 for the games (2026-12-16, K186, K187)

The games adopt **v0.64.3 in place of v0.64.2**. `"seasonalKit"`, `buildStamp` and `--port` stay as below. It can
alter screens in Firefox (the result's first part) and where a button's word is longer than its room; the
changes for a game:

- **The result's first part in Firefox** takes its least height from `--sk-first-min` (kit-set): a board result
  at large text is no longer cut. Nothing to change.
- **`.sk-btn` is a block** (`display: inline-block`, its text centred by `align-content: center`), not a flex
  container: a word breaks only where it is longer than the button's room. `align-items`, `justify-content` and
  `gap` stay on it for a rule that makes a button flex. A game rule that relied on `.sk-btn` being flex for an
  icon beside its text (a `gap` between them) sets `display: inline-flex` itself; the games' kit buttons hold
  text only.

**The proof of the release** (2026-12-16, commit `921bc24` of #184, the last code commit): a pnpm and an npm
consumer each installed `github:weudlll-cyber/seasonal-kit#921bc24` (React 19.3.1, TypeScript 5.9.3 NodeNext,
strict). Both typechecked a file that imports `ResultFrame` from `@seasonal/kit/react`; the installed
`package.json` says 0.64.3 and `css/components.css` holds `display: inline-block` and no `anywhere`.

In place of a played match (K182): button-row screens of Mini Games, Cases and Bingo were opened from scratch
clones with the kit's stylesheet, at 1280 x 630 and 1279 x 663 (150 %) and 390 x 844, in Chromium and Firefox.
The first two takes of the button rule failed there (Cases' "Hand over" in Firefox, Bingo's folded "Menu") and
were reworked. On the last rule, Cases' host bar and "Menu" and Bingo's "Menu" were opened again; Mini Games was
opened on `ad507ff`, one commit earlier (the last one only restores `align-items`, `justify-content` and `gap`).
Not opened: Mini Games' admin, any result Previous/Next row (none shows on these screens), and Bingo's Firefox
host console, player round, match end and classic result on the last commit (its capture run stalled; they were
opened on the commit before).

## v0.64.2 for the games (2026-12-15, K185)

The games adopt **v0.64.2 in place of v0.64.1**. `"seasonalKit"`, `buildStamp` and `--port` stay as below. It can
alter screens (below); the changes for a game:

- **`data-sk-fit-floor`** is set on the fitted root while the scale is the floor (and only where the floor is
  below the ceiling): a list that gives way by whole rows at the floor uses `[data-sk-fit-floor] .list`, not a
  rule on a scale number. `data-sk-fit` and `data-sk-fit-scale` as before (HANDBOOK "Fit states a game reads").
- **A window change fits as a fresh load does**: a fit that began at the last scale and ends on a screen that does
  not fit is searched again from 1. Mini Games' Mind "Nobody chose this round" at 1024 x 600 after 1920 x 950 and
  1280 x 720 is the case (a unit test reproduces it; the game's own run could not be repeated here, its test
  server did not start on the measuring machine: to be checked by the game on adopting).
- **The sign** of a `wholeRows` list stands under the last whole row; the room the cut leaves is below it. A game
  that placed something under such a box for the sign's room has nothing to change.
- **A result frame on a phone** scrolls once: `data-sk-floors-over` on `.sk-result-first` (kit-set) makes the reveal
  show whole where the floors alone are more than the box.
- **The fit counts a part with `contain: paint`** by its own box: Cases' flight trail no longer lowers `--fit`.
- **The game bar on a phone** keeps 0.75rem between two facts.
- **The docked screen** is never less high than its dock needs (`--sk-dock-need`, set by `DockedScreen`): a page
  that gives it less (Mini Games: 37 px against 108 px at 320 x 568 with a 32 px font) scrolls, and the chat bar
  no longer lies over the page's own badge. The open sheet in a short phone's flow gives back all but its least
  height, so one message line stays.
- **A phone reserves nothing for `--sk-dock-strip-height`**: nothing in the kit reads it there (`useDockReserve`
  is 0, the CSS reads it in the desktop view only); the room under the content is exactly the chat bar and the
  call slot (`showcase/dockPhoneReserve.spec.ts`). A game that sets it on a phone (Bingo's 150 px) changes nothing
  there; a gap under its screen on a phone comes from the game's own layout.
- **The fit's cost at a content change:** the style of what is in a part was read for every descendant at every
  fitting (Bingo's round: 757 ms of a 1074-1119 ms task); it is read once and kept until the part or the page
  changes (a test counts the reads: the second measure reads fewer). The effect on a game's tasks is for the game
  to measure on adopting. The probe's covered-parts step is one target (was 40; 1178 ms on Cases).
- **One step of Cases' stage, measured (1280 x 630 at 1.5, a scratch clone, one run each, v0.64.1 against this
  version):** the fit's own script in the longest animation frame of a step is 7-18 ms (select, open, owner,
  back; three `--fit` writes in about 330 ms) on v0.64.1 and 9-23 ms on v0.64.2, with the machine at 23-41 % and
  20-36 % load. What makes a step's long task (52-192 ms) is React's rendering of the new screen, not the fit;
  the first show's load is 1.7-1.8 s in both (the game's `useArenaLayout`). One run each on a loaded machine
  cannot tell a few milliseconds apart: the fit's cost at a step is not worse, and not measurably better here.
- **Mini Games and Bingo confirm items 1-3 (the one floor of the open sheet, the dock need, the fit state kept
  between windows) and the timing in their own end test after adopting**: the kit's showcase proves the sheet and
  the dock need, a unit test the window-order guard; the games' own screens are theirs to look at.

**The proof of the tag** (2026-12-15, merge `6664a54`, tag v0.64.2): a pnpm and an npm consumer each installed
`github:weudlll-cyber/seasonal-kit#v0.64.2` (React 19.3.1, TypeScript 5.9.3 NodeNext, strict). Both typechecked a
file that imports `FIT_FLOORS` from `@seasonal/kit` and `DockedScreen` from `@seasonal/kit/react`; the installed
`package.json` says 0.64.2 and `css/frames.css` and `css/scroll-box.css` hold `--sk-reveal-floor` and
`--sk-scroll-sign-lift`.

## v0.64.1 for the games (2026-12-15, K184)

The games adopt **v0.64.1 in place of v0.64.0**. `"seasonalKit"`, `buildStamp` and `--port` stay as below. No
screen looks different at rest: a fit takes the same scale as before, it only costs fewer layouts of the
whole screen.

**Starting an animation after the fit.** A screen's fit settles before its first paint (`useFitScale` runs
in a layout effect) and the kit marks it with `data-sk-fit-scale` on the fitted root. An entrance, drum or
ball animation that should not play while the fit still restyles the screen takes the class `sk-after-fit`:

```html
<div class="my-entrance sk-after-fit">…</div>
```

It stays paused until the root or the element itself carries `data-sk-fit-scale`, then runs from its first
frame. Without the class nothing changes. The mark is set once and never removed, so a later refit does not
pause it again.

**What is left of the cost** (Bingo `ef09ea0`, a scratch clone with this kit against v0.64.0, one demo match each,
1280 x 630 at 1.5, host console and player; the machine's CPU load 74 % mean before and 29 % after, so compare
the counts first):

| Longest task of a refit (ms)                         | v0.64.0 host / player | v0.64.1 host / player |
| ---------------------------------------------------- | --------------------: | --------------------: |
| Waiting room to the round, whole task                |           1491 / 1541 |             358 / 290 |
| of it the game's mounting before the first write     |             273 / 280 |               63 / 72 |
| of it the kit's fit                                  |           1218 / 1261 |             295 / 218 |
| Other changes of screen (10+ writes), the fit's part |     117-315 / 193-851 |       76-99 / 179-203 |
| An ordinary refit (3 writes), the fit's part         |       43-156 / 87-211 |         26-40 / 42-61 |
| Long tasks over 50 ms in the match                   |             242 / 286 |               21 / 43 |

A refit of three writes forced about 13 restyles and 12 layouts of the screen before and 7 and 6 now (a trace of
both). **The goal of no task of the fit over 50 ms at a change of screen is not met**: a new screen needs at least
two or three restyles and layouts of the whole screen (6-14 ms each under this load), and the fit's first try
cannot start before the game has mounted. **For Bingo:** its mounting before the first `--fit` write is 25-72 ms at
the change to the round, 25-60 ms at the other changes of screen, and up to 280 ms in the v0.64.0 run under 74 %
load; that part is Bingo's. A game's drum or ball animation takes `sk-after-fit` (above) so it does not start while
the fit still restyles. What would take the rest away is a change of how screens are sized, so that a try costs
less than a layout of the whole screen: the owner's question (BACKLOG 158).

## v0.64.0 for the games (2026-12-15, K180 to K182)

The games adopt **v0.64.0 in place of v0.63.2**. `"seasonalKit"`, `buildStamp` and `--port` stay as below.

**A game's first comparison shows new findings from new checks.** The probe now reports `coveredParts`,
`emptyPanels` and `twinRows`, lists findings taken while something moved apart, and keys a list's finding by
its row's place: the first run of sk-play or the sweep after adopting can show findings, NEW ones too, that
come from the checks and not from the game's changes. Judge each by its picture; a meant overlap is declared.

What a game may remove: its own `sk-scroll-box`, `useScrollHint` or `overflow-y` on `.sk-docked-main`, and an
`overflow-wrap` override of the result's names. `--sk-bar-scale` is defined on the kit's bars only.

No match was played for this release (K182): each screen it touches was opened directly in Bingo (`fix/kit-0.57.1`
2f08e47), Mini Games (`fix/scene-faults` e191f43f) and Cases (`kit/v0.44-adoption` 97ade9e), at 1280 x 630 and
1279 x 663 @ 1.5 and 390 x 844, and its picture read.

## v0.63.2 for the games (2026-12-14, K178, K179)

The games adopt **v0.63.2 in place of v0.63.1**. What a game sets for sk-play and sk-compare is in the
next section, unchanged. `sk-preview` takes its port by `--port` again, with no default: a game that
starts it with `--port` changes nothing in its script; one that relied on the default 4400 names a port.
The port is the preview's own, never the one in the game's `"seasonalKit"` entry.

## v0.63.1 sessions and names (2026-12-14, K177, K178): what each game sets

Each game that runs sk-play or sk-compare adds to its `package.json`, and to its Vite config
`buildStamp('<game>')` from `@seasonal/kit/vite` (HANDBOOK "Ports and folders of a game"). Without them
both tools stop and say so. Adopt v0.63.2, not v0.63.1 (section above). The ports below are the ones the games' own test configs use today.

| Game       | `"seasonalKit"`                                                               | Besides                                                                                               |
| ---------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Bingo      | `{ "game": "bingo", "port": 5392, "folder": "SeasonalPlay/bingo" }`           | the stamp in `apps/web`'s Vite config                                                                 |
| Mini Games | `{ "game": "mini-games", "port": 4410, "folder": "SeasonalPlay/mini-games" }` | its play spec runs one match per game: the same entry for all; its own `smg-build` check can give way |
| Cases      | `{ "game": "cases", "port": 5480, "folder": "SeasonalPlay/cases" }`           | the stamp in the client's Vite config                                                                 |

Mini Games' play opens the site on its preview website (`http://127.0.0.1:4410`): whatever serves the
game's page there must send the `sk-build` tag (the built game page carries it with the stamp).

The name rule changes what a player sees only with a long name: the closed chat bar and a plain
list's row. A game's own lists keep the rule itself (HANDBOOK "A player's name"). Seen in the gate:
Bingo's two card headings at 390 x 844 cut a name to "Dem…", which the rule forbids.

**The release gate** (K172): scratch clones of Bingo (`fix/kit-0.57.1` 97d7856), Mini Games
(`fix/scene-faults` 341ef6d8) and Cases (`kit/v0.44-adoption` 265a11e), each game's own demo match, all roles,
at the three windows, once on v0.63.0 and once on the branch (on Windows, 2026-12-14, 39-86 % load while the
games' own night runs used the machine).

| Game                       | NEW | GONE | STAYED | Longest slice over 50 ms: passes, worst (v0.63.0 to the branch) |
| -------------------------- | --: | ---: | -----: | --------------------------------------------------------------- |
| Bingo                      |   5 |   17 |     72 | 13 of 912, 92 ms to 6 of 984, 87 ms                             |
| Mini Games, the five games |   2 |    5 |    346 | 56 of 1404, 562 ms to 57 of 1572, 534 ms                        |
| Cases                      |   0 |    0 |     45 | 12 of 192, 291 ms to 11 of 192, 243 ms                          |

A second branch run at a lower starting load (39-67 %): Bingo 9 of 912, worst 185 ms; Mini Games 65 of 1968,
worst 2243 ms. **The goal of no slice over 50 ms is not met** (BACKLOG 171).

The NEW findings, by cause:

- **Bingo, 5** (standings at 390 x 844 and the pinned own row's link while moving): not from the branch. Bingo
  uses neither part whose look changed (no `ChatDock`, no `.sk-plain-list`). The second branch run differed from
  the first by 27 new findings on the same code, so two demo matches do not show the same states. That run also
  found the host console cut on the right while paused between rounds (1280 x 630 and 1279 x 663); the v0.63.0
  run had no pause, and whose fault it is was not analysed.
- **Mini Games, 2** (Safecracker: the player's round view scrolls in a 6-digit round): not from the branch. The
  v0.63.0 run has the same two findings for the host and the watching player.

## v0.64.1, with pnpm and npm (2026-12-15, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.29.0 and one with npm 11.19.0, both with
`ignore-scripts`, installed the branch's commit `8117746` (K171: before the merge) with react, `@playwright/test`
and vite from their ranges (npm: no `ERESOLVE`). In both: a strict `tsc` typecheck of `FIT_FLOORS` passed, and a
script found version 0.64.1, the floors of `FIT_FLOORS` and the class `.sk-after-fit` in `@seasonal/kit/fit.css`.
Both passed (on Windows) and were deleted afterwards. The release changes no screen at rest (K184); the screens
of Mini Games and Cases were opened at the three windows against v0.64.0 instead of a played match.

## v0.64.0, with pnpm and npm (2026-12-15, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.29.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's commit `f4d6dc8` (K171: before the merge) with react,
`@playwright/test` and vite from their ranges (npm: no `ERESOLVE`). In both: a strict `tsc` typecheck of the
three new probe lists (`Probe['coveredParts']`, `emptyPanels`, `twinRows`) and of `buildStamp` passed, and a
script found version 0.64.0 and `buildStamp` marking a dirty working tree `-dirty`. Both passed (on Windows)
and were deleted afterwards. In place of a played match (K182): the games' screens opened directly, above.

## v0.63.2, with pnpm and npm (2026-12-14, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's last code commit `e54ce06` (K171: before the merge), which holds
the minor and patch updates, with react, `@playwright/test` and vite from their ranges (npm: no `ERESOLVE`). In
both: a strict `tsc` typecheck of `buildStamp` and `startPreview` passed, and a script found version 0.63.2,
`sk-preview` stopping without `--port` and naming it, and taking the given port with no `"seasonalKit"` entry.
Both passed (on Windows) and were deleted afterwards. The release changes no screen (the preview command and
development dependencies), so no match was played (K171).

## v0.63.1, with pnpm and npm (2026-12-14, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's last code commit `2b1a708` (K171: before the merge) with react,
`@playwright/test` and vite from their ranges (npm: no `ERESOLVE`). In both: a strict `tsc` typecheck of
`buildStamp` and `startPreview` passed, and a script found version 0.63.1, the `sk-build` tag naming the given
game, and `sk-preview` refusing to start without a `"seasonalKit"` entry and refusing `--port`. Both passed (on
Windows) and were deleted afterwards. The release gate is in the section above.

## v0.63.0, with pnpm and npm (2026-12-13, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's last code commit `1c4f528` (K171: before the merge) with react and
`@playwright/test` from their ranges (npm: no `ERESOLVE`). In both: a `tsc` typecheck of `playMatch` with a
`PlayScript` passed, and a script found version 0.63.0, compared two runs with `dist/testing/playCompare.js` (one
NEW, its backslash and pipe escaped), and found `dist/scrollFloor.js` and `data-sk-floor` in `scroll-box.css`. Both
passed (on Windows) and were deleted afterwards. The games' demo matches are in the section above.

## v0.62.1, with pnpm and npm (2026-12-13, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.14.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's last code commit `c061d01` (K171: before the merge). In both: a `tsc`
typecheck of `playMatch` with a `PlayScript` passed, and a script found version 0.62.1 and the in-page pass with
its new parts. Both passed (on Windows) and were deleted afterwards. The release can alter no screen of a game
(testing entry only), so RELEASING asks for no played match; Bingo's and Mini Games' were played for the numbers
above and BACKLOG 170.

## v0.62.0, with pnpm and npm (2026-12-13, the release's own branch)

Two scratch consumers outside every repository, one with pnpm 12.26.0 and one with npm 11.19.0, both with
`ignore-scripts=true`, installed the branch's last code commit `857c12e` (K171: before the merge) with react and
react-dom 19.3.1, the newest their range gave (npm: no `ERESOLVE`). In both: a `tsc` typecheck of `useWholeRows`
and `ScrollBox wholeRows` passed, and a script found version 0.62.0, rendered the box with `react-dom/server`, and
found `--sk-scroll-cut` in `scroll-box.css` and the built helper. Both passed (on Windows) and were deleted
afterwards. The played matches of the three games are in the section above and in BACKLOG 156: Bingo's demo
match, Mini Games and Cases driven (they have none).

## v0.61.0, with pnpm and npm (2026-12-12, the release's own branch)

Two scratch consumers, one with pnpm 12.14.0 and one with npm 11.19.0, both with `ignore-scripts=true`, installed the
branch's last code commit `bdeead5` (K171: before the merge) with the peers and tools above (npm: no `ERESOLVE`) and
ran a script against the installed package: the version is 0.61.0; `@seasonal/kit/testing` exports `playMatch`,
`PLAY_DAY` (3 windows) and `PLAY_NIGHT` (13); `dist/testing/probeText.js` measures in one pass. A `tsc` typecheck of
a `PlayScript` passed in both. Both passed (on Windows) and were deleted afterwards. The release can alter no screen
of a game (testing entry, workflow and docs only), so no game played a match for it.

## v0.65.0 for the games (2026-12-17, K193, K194)

**Something visible changes.** Screens to look at when adopting, at the game's own windows: every list that
shows whole rows (its box can be fuller, gaps and paddings around it halved), every docked screen that scrolls
(the fold stands above a part's heading), the game bar at about 1024 px beside a side panel (icons only), a
result's "more" part on a small window at a large root font, and in WebKit a phone view with nested subgrids.

Adopt it in place of v0.64.6. Nothing has to change for the fixes. Each new part replaces code of a game's own:

- **Least rows** (`<ScrollBox leastRows={2}>`, `useLeastRows(2)`): replaces Cases `useLeastRows`, Mini Games
  `useRowsFloor` and `useOneRow`, and the `min-height` rules that read them.
- **Whole items** (`ref={useWholeItems({ lines: 2 })}`, a child `<li data-sk-more-line="and {n} more" />`):
  replaces Mini Games `useFit` (both), Bingo `FittedNames`, the website `useWholeItems`.
- **Pinned own row** (`data-sk-own`, a copy `data-sk-own-pin="top"` or `"bottom"`): replaces Bingo
  `useOwnRowPinned` and Mini Games `useOwnPin`, with their rules.
- **Docked page** (`sk-docked-page` on `#root` or the shell): replaces Bingo `shell/dock.css`, Mini Games
  `shell/pageFits.css` and the page sizing in `match/docked.css`, and the page sizing in Cases
  `shell/shell.css`, as far as they only size the page and set `min-height: 0` on `.sk-docked`.
- **Below the bar**: a game's sheet takes `--sk-bar-bottom` instead of a height of its own.

A game that needs something the kit lacks reports it before building it (K194).

**In place of played matches** (owner's test rule of this release): from scratch clones with the branch's
tarball, the screens were pictured at 1280 x 630 and 1279 x 663 (150 %) and 390 x 844: Cases' show from
registration to result (48 pictures), Mini Games' lobby, quick test, waiting room, one round and its result,
Bingo's lobby, player, watcher, host console and leaderboard.

**Delivery proof** (before the merge, commit `0969651`): a pnpm and an npm consumer with
`ignore-scripts=true` installed the kit at that commit; in both, `css/fit.css` and the compiled new modules
are there and a strict `tsc` accepts `useLeastRows`, `useWholeItems`, `useOwnPin` and `ScrollBox` from
`@seasonal/kit/react`.

## v0.65.1 for the games (2026-12-17, K195)

**Something visible changes**, on docked screens only: where v0.65.0 left a wide blank band above "More below"
(more than a sixth of the view) because the fold stood above a part's heading, the heading now shows with its
first row cut under it. Screens to look at: every docked screen with a list under a heading, on a phone above
all (Mini Games' waiting room). Adopt it in place of v0.65.0; nothing to change in a game.

Also visible: the **phone game bar** is inset like the screen's parts (the page's gutter; less only where six
44 px buttons would not fit beside it), so a game that added an inset of its own takes it out or sets
`--sk-bar-gutter`; and a part the fold cut only in its bottom border now stands above it; and a docked screen
whose box changes height while its content stays (the dock below growing) takes a new fold, where it kept the
old one and cut a control under "More below".

Mini Games' findings of its nightly on v0.64.6, measured again on this release: the two sign findings and
"Chat" over the build badge do not appear since v0.65.x; "Send" over the badge, the 63 px chat frame and the
Mind result marked as scrolling are fixed here. The Mind result: the game's rule on `data-sk-fit="scroll"` hides
the winners' table, and the screen then holds everything, so the mark stays and the sweep no longer reports
it. A dock that needs more than the window now makes the page
scroll instead of standing over what follows.

Mini Games' journey 22 (WebKit, a nested subgrid under the fit) is fixed by **v0.65.0** (`css/fit.css`); the
game closes it after two green nightly runs on v0.65.x.

**`sk-play` takes a game's own lines** (`playMatch(browser, script, { summaryLines: () => [...] })`): they
stand under the table in `summary.md`, also in a run that ends with new findings. A game that appends to
`summary.md` itself (Cases, the night's random seed) passes them here and takes its own writing out.

**Checked in the games** (no matches played): with this release's tarball the screens were pictured at
1280 x 630 and 1279 x 663 (150 %) and 390 x 844: Mini Games' waiting room, one round and its result, Cases'
stage and result, Bingo's lobby, player, watcher, host console and leaderboard; Mini Games' five games with
the chat sheet open at 320 x 568 and a 32 px root. Still open in Mini Games' sweep, and not from this release:
Seasonal Target's round scrolls at 1024 x 600, and its result's next-round panel lies over the standings panel
at some sizes (at 1920 x 950 with a 32 px root 134 px, v0.65.0 167 px).

**Delivery proof** (before the merge, commit `18de26d`): a pnpm and an npm consumer with
`ignore-scripts=true` installed the kit at that commit; in both, version 0.65.1, `css/bar.css` and the
compiled modules are there and a strict `tsc` accepts `playMatch`'s `summaryLines` and the parts of
`@seasonal/kit/react`.

## v0.65.2 for the games (2026-12-17)

**Something visible changes:** the viewer's pinned row now shows on a docked screen, where v0.65.0 and v0.65.1
never showed it. Screens to look at: every standings and result list that renders the copy. Adopt it in place
of v0.65.1.

- **Bingo** can now take both parts it held back. `useOwnRowPinned`: the row takes `data-sk-own`, the copy
  becomes the list's last child with `data-sk-own-pin="bottom"` (a child of the scrolling `ol` itself, not a
  list of its own below it). `FittedNames`: `ref={useWholeItems({ lines: 2 })}` on the list, the server's total
  less the names it sent in `data-sk-more-rest`, one last `<li data-sk-more-line="and {n} more" />`, the
  viewer's name `data-sk-own`.
- A game that styled the copy's `position`, `top`, `bottom`, `z-index` or `background-color` loses that: the
  kit holds them. A game that tints its own row writes the copy's tint as
  `background-image: linear-gradient(tint, tint)`; a `background` shorthand in its row rule takes the card's
  wash off the copy, which then stands on the page colour.
- A game that compares a played match with a run of an older kit sees "never came" once as NEW under the match
  and GONE under the first viewer.

**The delivery proof (2026-12-17, commit 332f3a2).** Two scratch consumers, one installed with pnpm 12.14.0 and
one with npm, both with `ignore-scripts`, got version 0.65.2 with the rest of the counted line, the opaque copy
and the match's own findings; a strict `tsc` accepts `<ScrollBox as="ol">` with `useWholeItems`; npm reports no
vulnerability.

**Seen in Bingo (scratch clone at e2351e7, both parts adopted)**, at the owner's three windows: the copy stands
at the standings' foot while the player's row is out of sight and not on the phone, where the row is the list's
last and in sight; "The cut" shows its names in two lines, then "and 24 more" of 30. Bingo's final placement
renders no copy.

## v0.66.0 for the games (2026-12-17)

**Nothing visible changes** for a game that does not take the new part. With it a game stops measuring the box its
own drawing fills: `const { ref, box } = useDrawingBox({ least })` (docs/HANDBOOK.md "A game's own drawing takes
its box from the kit").

- **Cases** (`apps/web/src/stage/`): `useArenaLayout.ts` drops its `ResizeObserver`, its `MutationObserver` on the
  screen's style and `onNextFrame`, and plans in a layout effect on `box`; its `scroller` ref and the hook's `ref`
  go on `.arena-scroll` together (`Stage.tsx`, `useStandingPlates.ts` pass it on). `arenaReading.ts` takes
  `width`, `height` and `fit` from `box` in place of `offsetWidth`, `offsetHeight` and `getComputedStyle`. On a
  phone the planned rows are the least height: `least: phone ? Math.ceil(planned.height / box.fit) : 0`; on a PC
  the arena is absolute in the stage and needs none. The 17 px kept for a phone's scrollbar stay Cases'.
  `usePlaqueFit.ts` sizes text in a list and keeps its own observer; `rowsPlan.ts` and `phonePlan.ts` are as
  before.
- **Mini Games**: `packages/ui/src/scene/SeatRing.tsx` takes the ring's box from the hook in place of
  `useBox.ts`' observer and `offsetWidth`/`offsetHeight`, and reads its three probes when `box` changes.
  `CheerRow.tsx` takes its height from its figures, so it is no drawing box: `useBox.ts` stays for it, or it gets
  a least height of one figure. `games/seasonal-target/web/measure.ts` `useTileSize` sizes a grid that is as high
  as its tiles: it moves over only with a wrapper whose `least` is the rows' height at its width.
  `games/mind-games/web/bandLayout.ts`, `chipOrigins.ts` and `FlightBand.tsx` read where elements stand, not a
  box, and stay.

**Seen (scratch clones, not pushed)**, at the owner's three windows: Cases' stage (fix/sc-n67 383fd56) with
`useArenaLayout` on the hook is laid out as before it, and Mini Games' Mind Games table (master 8eabad4b) has the
same ring box and seat places to the pixel; a phone draws no ring there.

**The delivery proof (2026-12-17, commit 3bfa3fb).** Two scratch consumers, one installed with pnpm and one with
npm, both with `ignore-scripts` and React 19.3.1, got version 0.66.0 with `dist/drawingBox.js`, the hook and the
contained rule; a strict `tsc` accepts `useDrawingBox` with a least height that follows the width; npm reports no
vulnerability.

## v0.66.1 for the games (2026-12-17)

**Visible:** on a phone, a screen that stands at its fit floor follows a step without stalling. Nothing looks
different at rest.

- **Every game** adopts the version and changes nothing for the first part.
- **Cases** takes `box.inSight` from `useDrawingBox` in place of its own reading of the screen's height
  (`apps/web/src/stage/arenaReading.ts`, its BACKLOG 112) and subtracts what stands above the box in the docked
  screen (the prize row). The hook's `box` is new when the height in sight alone changes.

**Measured** on Cases' phone stage (fix/sc-n67 2d641e5, 390x844, Quick Test seed sc-n32-30, cases 14, 22 and 5,
production build, no profiler, machine 16 % at rest):

| Step   | Longest frame before / after     | Longest task before / after   |
| ------ | -------------------------------- | ----------------------------- |
| Select | 767, 383, 317 / 117, 100, 117 ms | 413, 220, 232 / 81, 72, 73 ms |
| Open   | 317, 667, 417 / 50, 117, 150 ms  | 310, 337, 415 / 80, 90, 86 ms |
| Back   | 483, 517, 400 / 83, 83, 83 ms    | 485, 484, 391 / 91, 97, 67 ms |

v0.66.0 did not cause it: the stage's own measuring on v0.65.2 had tasks up to 1,391 ms. The same steps with no
refit at all have tasks of 53 to 91 ms: one restyle of the stage's 2,000 elements, which a step pays anyway.

**The delivery proof (2026-12-17, commit 0fc40be).** Two scratch consumers, one installed with pnpm and one with
npm, both with `ignore-scripts`, React 19.3.1 and Vite 8.4.2, got version 0.66.1 with the floor-first fit and
`inSight`; a strict `tsc` accepts `box.inSight`; npm reports no vulnerability. With Vite 8.3.4, the floor of the
kit's peer range, npm reports GHSA-p4f5-76q4-ffq7 (8.3.0 to 8.3.6); no game is on an affected version.

## v0.66.2 for the games (2026-12-18)

**Visible:** a table's pinned own row shows below its head; a panel that ends in a list has "More below" at its
foot with no blank band; screens with lists may stand larger, and a screen with a table wider than its box stands
smaller.

- **Every game** adopts the version. Where a fitted screen has `leastRows` lists, look at it again: the fit reads
  each least height at the scale it judges, and it no longer keeps the one of another scale.
- **Mini Games** gives its pinned rows back to the standings and placings tables: a `tr` with
  `data-sk-own-pin="top"` in the table, inside the box. Its names need a least width (HANDBOOK "A player's name",
  K177): on the Seasonal Target result at 1024 x 600 the screen now stands at 1.03 without scrolling, and the
  placings' names are shortened to "b.." there. With a least width the table is wider than its box, and the fit
  takes a smaller scale.
- **A game that measured an area ending in a list itself** takes `.sk-list-area` and `.sk-list-rest`.
- **A count line that is a button** carries `data-sk-more-line` on the button inside its `li`.

**Measured** on Mini Games (451bb8f3), Seasonal Target's result, 30 bots, the same match on both kits; each
window loaded, then nudged by 1 px:

| Window     | v0.66.1 load / nudged | v0.66.2 load and nudged |
| ---------- | --------------------- | ----------------------- |
| 1280 x 630 | 0.99 / 0.6, scrolls   | 1.25                    |
| 1279 x 663 | 1.17 / 1.16           | 1.5                     |
| 1024 x 600 | 0.6 / 0.6, scrolls    | 1.03                    |
| 1280 x 720 | 1.5 / 1.5             | 1.5                     |

Target's round with "Players" open still scrolls at 1024 x 600: the scene's picture at the floor is 246 px high
where the stage has 137 to 182 px beside the panel. That size is the game's.

**The delivery proof (2026-12-18, commit a72b8c5).** Two scratch consumers, one installed with pnpm and one with
npm, both with `ignore-scripts`, React 19.3.1 and Vite 8.4.2, got version 0.66.2 with `.sk-list-area`, the least
heights asked at each scale and the pinned copy at any depth; a strict `tsc` accepts the hooks; npm reports no
vulnerability.

## v0.66.3 for the games (2026-12-18)

**Visible:** Cases' phone stage is larger (it stands at 1 where it stood at 0.6); a screen whose lowest part keeps air
under it (a `margin-bottom`) takes a smaller scale by that air; a panel that stood past its rows into the game's air
no longer does. At display scale 1.5 no row shows under a pinned own row.

- **The package carries this file** (`node_modules/@seasonal/kit/docs/DELIVERY.md`): each release's steps for the
  games are beside the code a game installed. The delivery proof checks that the file is in the pnpm and the npm
  consumer.
- **The `vite` peer range is `^8.3.7`**: 8.3.0 to 8.3.6 carry GHSA-p4f5-76q4-ffq7 (critical). Cases and Bingo are on
  8.3.4 (HANDBOOK "The stack"): they update Vite with this release.
- **Cases** adopts the version and reads the stage at the owner's three windows: at 390 x 844 the stage's scale was
  0.6 at every step (idle, select, open, back) and is 1; at 1280 x 630 and 1279 x 663 at 1.5 it is 1 as before.
  `box.inSight` (v0.66.1) is still the game's to adopt (its BACKLOG 112).
- **Mini Games**: where a panel has a bottom margin the fit now counts it. Seasonal Target's result at 1280 x 630
  stands at 1.38 where it stood at 1.49, and the Placings panel ends level with the standings panel beside it (456
  and 456 px, it ended at 469 and 456), no longer into the frame's air; at 1279 x 663, 1024 x 600 and 1280 x 720 it
  stands as before and the panels end level. The game's marker `.room-result-rows` is no longer needed for this.
- **Bingo**: the pinned own row (`data-sk-own-pin`) has a pixel of cover toward the rows (`box-shadow` in
  `css/scroll-box.css`); look at the standings at 1279 x 663 at 1.5 once.
- **A part with air under it**: a game whose lowest part has a bottom margin that it meant as air inside the box
  stands a little smaller; one that meant it as air outside the box sets the margin on the box instead.

**Measured** (scale the fit gives; the same screens on v0.66.2 and v0.66.3):

| Screen                               | Window     | v0.66.2 | v0.66.3 |
| ------------------------------------ | ---------- | ------- | ------- |
| Cases' phone stage, every step       | 390 x 844  | 0.6     | 1       |
| Cases' stage, every step             | 1280 x 630 | 1       | 1       |
| Cases' stage, every step             | 1279 x 663 | 1       | 1       |
| Mini Games, Seasonal Target's result | 1280 x 630 | 1.49    | 1.38    |
| Mini Games, Seasonal Target's result | 1279 x 663 | 1.5     | 1.5     |
| Mini Games, Seasonal Target's result | 1024 x 600 | 1.03    | 1.03    |
| Mini Games, Seasonal Target's result | 1280 x 720 | 1.5     | 1.5     |

**The delivery proof (2026-12-18, commit 09ddeb8).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1 and Vite 8.4.2, got version 0.66.3 from the commit. In both,
`docs/DELIVERY.md` is in the installed package and holds this section, and `dist/fitParts.js` and
`dist/fitMeasure.js` carry the content-height check and the margin; npm reports no vulnerability.

## v0.66.4 for the games (2026-12-18)

**Visible:** a panel that ends at the fold shows its whole foot (Cases' winners panel at 1280 x 630 at 1.5: the
third prize card has its padding and the panel's border under it; the page's top gap is 4 px where it was 16 px,
that is the price); the phone game bar has the screen's gutter above it, 16 px at 390 x 844, where it sat directly
under the header; nothing else on a screen changes.

- **Cases** (adopting v0.66.4): the fold below a part's whole foot, measured in a scratch clone with the owner's three
  long names: the panel's foot was 16.5 px under the fold at 1280 x 630 at 1.5 and is whole now (-0.5 px, the fold
  stands on its border); at 1279 x 663 the panel ends 14.5 px above the fold. The phone bar's top gutter needs no
  change in the game. `usePinFit` takes the place of the plaque row's own observer
  (`apps/web/src/stage/usePlaqueFit.ts`, its BACKLOG 112): `const { ref, pin } = usePinFit()`, `pin.pinned`.
  The game deletes the observer and its clientHeight read.
- **Mini Games**: Seasonal Target's result was not reproduced as 0.6. In a scratch clone of master fa2bdd7d with 30
  bots with long names it stands at 1.04 (1280 x 630 at 1.5) and 1.06 (1279 x 663 at 1.5) on v0.66.4, at 0.90 and
  1.04 on v0.66.3, and scrolls at 0.6 at 1024 x 600 on both (the game's layout: the scene's picture at the floor is
  taller than its stage). At 1280 x 630 the screen's height is a plateau just under its room (395.4 of 397 px from
  scale 0.97 to 1.04, 408 at 1.05): a pixel less room puts it over at every scale and it stands at the floor. No kit
  change; the question is in docs/OPEN.md 176. A rule added or changed at run time is seen now: the fit refits on a
  change of the document's style sheets, and `document.dispatchEvent(new Event('sk-refit'))` asks for one refit.
- **The kit's own page**: the fit's `MutationObserver` on `document.head` and the `sk-refit` listener run only when a
  style sheet changes or a game asks; a normal play costs nothing.

**Measured** (scale the fit gives, v0.66.4; the same windows at 1.5, Chromium):

| Screen                               | Window     | v0.66.3 | v0.66.4 |
| ------------------------------------ | ---------- | ------- | ------- |
| Mini Games, Seasonal Target's result | 1280 x 630 | 0.90    | 1.04    |
| Mini Games, Seasonal Target's result | 1279 x 663 | 1.04    | 1.06    |
| Mini Games, Seasonal Target's result | 1024 x 600 | 0.6     | 0.6     |

Cases' pictures (result at 1280 x 630 and 1279 x 663, the phone stage at 390 x 844) were looked at full size by the
author: the foot is whole and the bar has its space above.

**The delivery proof (2026-12-18, commit cea9065).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1 and Vite 8.4.2, got version 0.66.4 from the commit. In both,
`docs/DELIVERY.md` is in the installed package and holds this section, `dist/pinFit.js`, `dist/sightWatch.js` and the
`usePinFit` export are present, `dist/foldHeadings.js` carries the foot test, `dist/fit.js` the style-sheet observer
and the `sk-refit` listener, and `css/bar.css` the bar's top gutter; npm reports no vulnerability.

## v0.66.5 for the games (2026-12-18)

**Visible:** (1) the 1 px strip under a pinned own row is gone: the copy's ground reaches the box's edge at every
display scale (Bingo's standings at 1279 x 663 at 1.5; the old rule leaked a row's pixels at about a third of the
window heights between 600 and 720 px, the new one at none); the pin sits 1 px past the box's edge, and under a
pinned table head the copy covers nothing outward. (2) A list's least height holds its rows whole and the line
after them: Mini Games may put the team line back into the scroll box; "More below" then shows under the third
whole placing and the line is reached by scrolling. (3) In Safari the fit page's value is written (it was refused
since v0.64.0, so a fitted screen could stay at its first size under the website's policy). (4) The preview's chat
stand-in is **unchanged**: it is the real dock's height (116 px); no game needs to measure again for it.

- **Bingo**: the pin's rule is in `css/scroll-box.css` (`[data-sk-own-pin]`): delete any cover of your own at the
  pinned row's foot. Note for the game: the pin's `box-shadow` is `!important` and replaces your own shadow on the
  pinned copy (the accent bar `.rank-row.is-own { box-shadow: inset 3px 0 0 }`), as since v0.66.3; a question for
  the owner is in docs/OPEN.md 178.
- **Mini Games**: `useLeastRows(3)` counts a line after the rows by itself; the `.room-result-rows` team-line
  workaround is not needed. Seasonal Target's result: strip 116 px in website-mode preview (the stand-in is the
  real dock); 30 bots as host 0.90 (1280 x 630 at 1.5) and 1.10 (1279 x 663), as a member 0.93 and 1.05. The
  trial's 0.76 and 0.74 with 31 players and a strip near 170 px are not reproduced: send the exact state (docs/OPEN.md
  176).
- **Cases**: no change needed.
- **The website**: no change needed.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones with this build, the
owner's three windows, every picture looked at full size, none written to):

- Checked in Bingo at `fix/owner-answers-2026-12-15` 2288634: the standings of a running round (the bottom pin above
  "More below") at 1280 x 630 and 1279 x 663 at 1.5 and at 390 x 844 (no pinned copy shown there), no fault.
- Checked in Mini Games at `master` ee8b68ab: Guess The Number's team-match result (Placings with three whole rows
  and the team line, "More below" under the lists) at the three windows, no fault. Seasonal Target's result is
  measured above.
- Checked in Cases at `fix/sc-n67` a7d0443: the start page (live and ended; the lobby list with `useLeastRows`) and the
  result at the three windows, no fault.
- Checked in the website (`seasonal-entertainment`) at `master` 02c1ab0: it uses none of the changed parts (no
  scroll box, least rows or fit), so no picture.

**Not fixed, noted:** two nightly browser flakes (docs/OPEN.md 177); TypeScript 7 stays out because
`typescript-eslint` does not support it yet (OPEN 148).

**The delivery proof (2026-12-18, commit dd41f83).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1 and Vite 8.4.2, got version 0.66.5 from the commit. In both,
`docs/DELIVERY.md` is in the installed package and holds this section, `css/scroll-box.css` has the pin's offset,
`css/fit.css` the slot rule for `--sk-fit-page`, `dist/leastRows.js` the line count, `dist/fitPage.js` the write
through the CSS object model and `dist/react/usePinFit.js` is present; both typecheck a file that imports
`usePinFit` and `useLeastRows` under `--strict`; npm reports no vulnerability.

## v0.66.6 for the games (2026-12-18, K202)

**Visible:** a game's own shadow on the pinned own row shows again; Bingo sets `--sk-own-pin-shadow` to get its accent
bar back. Since v0.66.3 the kit's `box-shadow` on the pinned copy (`!important`, as it holds the copy's edge cover)
replaced the game's own, so Bingo's pinned own row had no accent bar at the left edge. The copy's shadow list is now the
game's `--sk-own-pin-shadow` first, then the kit's cover; the copy still reaches the box's clip edge as in v0.66.5. A
game that sets nothing is unchanged (a zero, see-through shadow stands in front of the cover).

**What a game does:** set the token on the row itself, next to the row's own `box-shadow`, with the same value (a valid
`box-shadow` list; docs/HANDBOOK.md "The viewer's own row is pinned while out of sight"). A game with no shadow of its
own on the row does nothing.

- **Bingo**: in `results.css`, `.rank-row.is-own { box-shadow: inset 3px 0 0 var(--sk-color-accent);
--sk-own-pin-shadow: inset 3px 0 0 var(--sk-color-accent); }`. The pinned copy of the standings then shows the
  bar. One line of the game's; the final placing's pin (`FinalPlacement`) is a list that holds the row, so the row
  keeps its own shadow and nothing changes there.
- **Mini Games**: no change needed. The pinned copies (the ranking, the result tables, the standings) have no shadow of
  their own on the own row; the check below shows the copy as before.
- **Cases**: no change needed. It uses no pinned own row.
- **The website**: no change needed. It uses no pinned own row.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones with this build, the
owner's three windows, every picture looked at full size, none written to):

- Checked in Bingo at `fix/owner-answers-2026-12-15` 3f0d611: the standings of a match whose viewer is out of the round
  ("Preview: you watch", the viewer's own row #20 pinned above "More below") at 1280 x 630 and 1279 x 663 at 1.5 and at
  390 x 844 (no pinned copy shown there). Before the token the copy had the tint and no bar; with the token set in the
  scratch clone (`results.css`, the line above) the copy shows the bar, and no pixel of the row under it shows at the
  foot. No fault.
- Checked in Mini Games at `master` e3cab1b: a running round's ranking with 40 bots (the viewer's own row pinned at
  the top of the ranking) at the three windows: the copy is as in v0.66.5, no fault. The game sets no token.
- Checked in Cases at `fix/sc-n67` 0048e80 and in the website (`seasonal-entertainment`) at `master` 02c1ab0: a search
  of both clones for `sk-own-pin`, `sk-own` and `useOwnPin` finds nothing, so neither uses the pinned own row and
  neither has a picture.

**Not touched, as ordered:** the two nightly browser flakes (docs/OPEN.md 177); TypeScript 7 stays out until
`typescript-eslint` supports it (OPEN 148).

**The delivery proof (2026-12-18, commit 0c58502).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1, Vite 8.4.2 and Playwright 1.66.0, got version 0.66.6 from the commit. In both,
`docs/DELIVERY.md` is in the installed package and holds this section, `css/scroll-box.css` has the pin's
`var(--sk-own-pin-shadow, 0 0 0 0 transparent)`, and `dist/react/ScrollBox.js` and `dist/react/useOwnPin.js` are
present; both typecheck a file that imports `ScrollBox` and `useOwnPin` under `--strict`; npm reports no vulnerability.

## v0.66.7 for the games (2026-12-19, K203)

**Visible:** a screen stands at the same size however it was reached. A fresh load, a refit after the window changed
and a resize away and back now give the same scale for the same content and window; before, Mini Games' Seasonal
Target result stood at 0.6 after a load and at 0.69 after the window had been taller and back (0.79 and 0.88 at
1279 x 663), and its next-round screen at 0.74 and 0.84. Seasonal Target's player result at 1280 x 630 at 1.5 stays
at the floor 0.6 on every path: that is the game's layout, see the note below. And no part stands past the box that
holds it: Mini Games' host next-round screen at 1280 x 630 stood at 0.95 with its "Match standings" panel 1.6 px
below the edge of its scrolling grid (the panel's corners cut off); it stands at 0.9 on every path, whole.

**Four causes, each fixed where it sits** (no second search pass, no repeat until stable):

- A list's least height was read with the pinned own row's copy on show or hidden, whichever the moment held (the
  copy appears and goes with the scroll box's own mark; `./leastPin` hides it while the rows are read and counts its room
  once, where the own row lies past the counted lines). Mini Games' standings list flipped between two heights
  every 160 to 330 ms and the fit read the phase it caught.
- A screen's first fitting read text sizes that scale only on a marked root, and the root was marked at the end; every
  later fitting read them scaled. The root is marked before the first reading.
- A refit started its search at the remembered scale, a load at 1, and the used height is not monotone in the scale
  (a part that ends flush with the box's edge is read at its natural bottom, so single scales fit alone). A refit now
  answers from memory only where the memory holds, and otherwise searches as a load does. **Cost:** a refit that no
  longer holds takes one more layout (the bound in `src/fitMemory.test.ts` is four scales, was three).
- The reading compared the fixed parts with the fit's box only. A game's own box between them that scrolls or clips
  (`overflow-y` other than visible) is their real room where it is lower: Mini Games' result grid scrolls by design
  and is 2 px lower than the box, so the panel read as fitting (395.4 of 397 px) while it stood 1.6 px below the grid's
  edge. A part that stands below such a box now counts the px as used (`src/fitClip.ts`). No game's names are read.

**What a game does:** nothing. No new API, token or class.

**Note for Mini Games (Seasonal Target player result, `seasonal-target-result`):** at the floor 0.6 at 1280 x 630 at 1.5
the room is 397 px and the right column is 438.8 px: the "Next round" panel (`room-result-next`, with the players
list at its least) is 207 px and the "Match standings" panel (`room-result-more`) is 153 px (head, first row, the
pinned copy's room, the strip), 42 px more than the room (with the large roster of the review: 31 placings, 8 team
members). The kit cannot give more: the column needs about 42 px less at the floor (a shorter players list, fewer
lines in the panel, or a standings panel without the pinned row's room). It is the game's layout; nothing was changed
there. Also for Mini Games: the result grid's side column has `min-height: 0`, so the "Match standings" panel's own
minimum (133 px) is not honoured when the column is short; the fit now sees it (above), the column keeps its layout.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones, this build against
v0.66.6, the owner's three windows, every picture looked at full size, none written to):

**Screens whose scale changed against v0.66.6** (same content on both kits: the main root's reading at scale 1 equal
within 1 px; Mini Games' Seasonal Target at 1280 x 630 and 1279 x 663 at 1.5, small roster = the host's next round
with one standings row, large roster = 31 placings; the paths are load / back after +90 px of height / reload):

| Screen                                         | Window     | v0.66.6 (load / back / reload) | v0.66.7 (every path) |                     |
| ---------------------------------------------- | ---------- | ------------------------------ | -------------------- | ------------------- |
| Seasonal Target, host next round, small roster | 1280 x 630 | 0.8 / 0.9 / 0.8                | 0.9                  | higher              |
| Seasonal Target, host next round, small roster | 1279 x 663 | 1.05 on all                    | 1.05                 | same                |
| Seasonal Target, next round, large roster      | 1279 x 663 | 0.74 / 0.84 / 0.74             | 0.84                 | higher              |
| Seasonal Target, next round, large roster      | 1280 x 630 | 0.66 on all                    | 0.65                 | **lower**           |
| Seasonal Target, player result, large roster   | 1279 x 663 | 0.79 / 0.88 / 0.79             | 0.79                 | back path **lower** |
| Seasonal Target, player result, large roster   | 1280 x 630 | 0.6 / 0.69 / 0.6               | 0.6                  | back path **lower** |
| Guess the Number, result and next round        | 1279 x 663 | 0.83 / 0.89 / 0.83             | 0.89                 | higher              |

Every other screen of the four games, at the three windows, stands at the same scale (Safecracker 0.74 / 0.62 / 0.6,
Guess the Number at 1280 x 630 0.72, every phone 0.6). Proof for each lower one, with v0.66.6's own readings of the
same content:

- _Next round, large roster, 1280 x 630: 0.66 to 0.65._ The owner's decision of 2026-12-20: 1 px of the copy's room,
  which the reading now counts. Both pictures are whole; nothing was cut at 0.66, nothing is cut at 0.65.
- _Player result at 1279 x 663, back path 0.88 to 0.79._ v0.66.6 read 434.8 px used of 430 at 0.85 and 444.4 at 0.92:
  0.88 stood about 8 px over its room, and was kept only by the memory path (the bug of this release). The picture at
  0.79 is whole.
- _Player result at 1280 x 630, back path 0.69 to 0.6._ v0.66.6 read 451.8 px used of 397 at 0.61 and 462.5 at 0.76:
  0.69 stood about 55 px over. The earlier picture at 0.69 showed "Match standings" cut at the stage's bottom; the
  one at 0.6 is whole (the column is still 42 px over its room at the floor: the note above).

- Checked in Mini Games at `fix/kit-0665` 71a08485 (the branch's tip c3079024 differs only in docs and
  `e2e/review.spec.ts`; the app is the same): Guess the Number, Safecracker and Seasonal Target, their result and
  next-round screens at the three windows, every picture looked at full size, and the three-path probe on Seasonal
  Target, Guess the Number and Safecracker. Bomb Defusal's screens cannot be shown by the review tool (a bot ends the
  round before they are seen, on either kit): no picture, and no scale was compared. No fault.
- Checked in Bingo at `fix/owner-answers-2026-12-15` 2a36a9d: lobby, waiting room, player round, host, spectator, between
  rounds, cut card, phone standings and the three results: 13 of 31 pictures byte-identical, 18 differ only inside
  small boxes (the card numbers and the draw count; one between-rounds picture caught another carousel slide);
  every picture looked at or boxed by its differing pixels, no layout change. No fault.
- Checked in Cases at `fix/sc-n67` 0048e80: all 18 screens at the three windows on both kits, and with one seed
  (`--seed fixed1`) the screens that differ most (ceremony end, stage, owner player, opened player, result): the same
  layout; what differs is the case colours and avatars the game draws at random. No fault.
- Checked in the website (`seasonal-entertainment`) at `master` 02c1ab0: a search for the fit, `useLeastRows`,
  `leastRows` and the pinned own row finds nothing, so it has no picture.

**Not touched:** the flush-bottom reading in `src/fitMeasure.ts` (BACKLOG 179, a quirk of the measure that makes single
scales fit alone); the two nightly browser flakes (OPEN 177); TypeScript 7 (OPEN 148).

**The delivery proof (2026-12-21, commit 09c5292).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1, Vite 8.4.2 and Playwright 1.66.0, got version 0.66.7 from the commit. In both,
`docs/DELIVERY.md` is in the installed package and holds this section, `dist/fitClip.js` is present; both typecheck a
file that imports `ScrollBox` and `useFitScale` under `--strict`; npm reports no vulnerability. CI on the merge commit
was green (run 50704485388, CodeQL too).

## v0.66.8 for the games (2026-12-21, K204)

**Visible:** a list moves only by the user. While a person scrolls, and after they have let go, the list stays exactly
where they left it: nothing is moved, cut, made shorter or hidden after the last wheel step, drag, touch or key, and a
row may stand half under "More below". Every list reaches its true end with the wheel over any point of it, the
"More below" strip included (it was dead for the wheel at the display scales of the owner's windows, 1.5 and 2). Whole
rows are applied where a screen is shown or laid out anew without a user scroll, as before; the first three placings
stay in sight without scrolling (K138). No screen's fit scale changes with this release.

**Causes, found in the code and removed (not patched):**

- The whole-rows watcher planned again when a scroll came to rest (`src/wholeRowsWatch.ts` `watchRest`: `scrollend`, or
  150 ms of quiet, in v0.66.7) and wrote `scrollTop`, the cut and the hidden rows (`src/wholeRows.ts` 230-262, the
  `downward` direction at `src/wholeRowsPlan.ts` 98), and a pass that moved the box started another. That was the
  swing of Bingo's final list (scrollTop 71, 61, 40, 80, 103, 93 after five wheel steps, 2.1 s), the 4 to 6 px of
  one more move after a wheel run (up to 56 px after a drag) and the rows hidden for one or two frames. Measured in
  Bingo's host result at 1280 x 630: 281 kit writes of `scrollTop` in one 90-step wheel run, the end never reached
  (494 of 543). All of it is gone: the plan runs when a screen is laid out (first run, `afterFit`, its own size, the
  strip's mark changing); a box a user has scrolled is never given a position again.
- The fold's watcher changed the strip's height by the scroll position at the end of each scroll
  (`src/foldHeadings.ts` 161, `watchRest(box, soon)`), which stopped Bingo's phone page short of its end. Gone with
  the rest pass.
- A cut had no limit (`src/wholeRowsPlan.ts` 123): in Bingo's lobby, 50 matches in two columns at 1280 x 630, it was
  183.4 px of a view of 299 (61 %), a blank band that took the wheel and did not scroll. A cut larger than half the
  view is none (`BAND`, `footCut`).
- Chromium at a display scale of 1.5 or 2 gives a wheel over a scroll box's border to nobody: the event reaches the
  page with the box as target and nothing scrolls (a page of one box and nothing else: it scrolls at 1 and 1.25, not
  at 1.5 and 2; the wheel's `deltaY` is the asked distance divided by the scale, 100 asked, 67 at 1.5, 50 at 2). The
  strip and a cut band are border, so they were dead for the wheel in the owner's windows; the kit's showcase at
  scale 1 never showed it. `src/scrollStrip.ts` carries that one wheel: the box is moved by the distance the browser
  would have given it (BACKLOG 180). It is the one scroll the kit writes at a user's scroll, and it is the user's own
  wheel; a touch that starts on the strip is not carried (BACKLOG 182).
- A measure moved the box it measured (`src/leastRows.ts`, `take`): the least height lifts the rows' room and hides the
  pinned copy while it reads, the content is shorter for that moment, and a box scrolled to its end was pulled up by the
  browser. The note "More below" going away at the end made the measure run: Bingo's host result stepped between 533
  and 524 px at every wheel step and never settled at its end (524 of 533 at 1280 x 630, 536 of 585 at 1279 x 663). The
  position is put back as found, and after the least height is written: the box is taller while it is lifted (Mini
  Games' ranking at 390 x 844, 83 px for 65), and a position put back at that moment is cut to what the taller box can
  scroll. The first version of the fix put it back too early: Mini Games' safecracker ranking then swung between
  1006, 988 and 1032 of 1032 at every wheel step at the list's end, the pinned own-row copy coming and going with it
  (frame trace of the passes: `take` started at 990, ended at 972 with the box 83 px tall).
- A game's `overscroll-behavior: contain` on a list that does not scroll took the wheel and passed it to nobody
  (Bingo's standings on the phone, where the page scrolls instead: the page stopped at 500 of 787 with the pointer over
  the list, 600 of 961 on the player's round). A box that does not scroll gives the wheel on whatever the game set
  (`css/scroll-box.css`, `data-sk-scrolls="false"`).
- The watcher laid a box out anew when its strip mark was written `false` and `true` again in one step; it now compares
  the mark before and after (`src/wholeRowsWatch.ts`).

**What a game does:** nothing. Bingo's `overscroll-behavior: contain` on its standings list (`matchSide.css`) may stay;
it works again as soon as the list scrolls.

**For Mini Games:** the review command on `fix/kit-0665` imports `node_modules/@seasonal/kit/dist/testing/serverBuild.js`
by path. `checkServerBuild`, `headCommit` and the type `ExpectedBuild` are exported from `@seasonal/kit/testing` now:
the command can switch to the export (a unit test of the package's testing entry, and both scratch consumers of the
delivery proof import them from there).

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones, this build against
v0.66.7, the owner's three windows, every picture looked at full size, none written to). Per box and window the wheel
over the middle and over the strip, and a drag of the scrollbar, frame by frame; after the user stops, `scrollTop`,
height, cut and hidden rows were compared over 450 ms and more:

- Checked in Bingo (`seasonal-bingo-royale`) at `fix/owner-answers-2026-12-15` 2a36a9d: the lobby, the player's round,
  the host's running round, the host's result and the watcher's result at the three windows (15 pictures, 60 runs).
  Every list reaches its true end by the wheel over the middle and over the strip; after the user stops nothing
  changes (no `scrollTop`, height, cut or hidden row, no script write). Against v0.66.7 the pictures are identical or
  differ only in the game's random content (ball numbers, card numbers, the match code); the fit scales are the same.
  The phone page shows a row half under "More below" by design (K204). No fault.
- Checked in Mini Games (`seasonal-mini-games`) at `fix/kit-0665` c3079024: Guess the Number, Safecracker and Seasonal
  Target, waiting, round, result, spectator's result, next round and match over at the three windows (54 pictures a
  build), and again Safecracker and Seasonal Target round and result with the final build. All 27 logged fit scales
  are equal; every list (160 boxes and more) reaches its end by the wheel; nothing moves after rest. This check found
  the early restore above (Safecracker's ranking at 390 x 844); with the final build it ends at 1022 of 1022 and
  stays. Bomb Defusal and Mind Games were not shown: the review tool cannot show Bomb Defusal. Two things seen on
  v0.66.7 as well are not the kit's: Seasonal Target waiting at 1280 x 630 has its "More below" touch the brown floor
  band, and Seasonal Target's round at 390 x 844 has a blank band under the panel. No fault of this release.
- Checked in Cases (`seasonal-cases`) at `fix/sc-n67` 0048e80: all 18 screens at the three windows (54 pictures). The
  fit scale is identical on all 54; the 28 scroll boxes reach their true end by wheel and drag; nothing changes after
  rest. Its only `leastRows` box (the lobby's) has no overflow on any review screen, so it was not exercised. No fault.
- Checked in the website (`seasonal-entertainment`) at `master` 02c1ab0: a search for the fit, `useLeastRows`,
  `leastRows` and the pinned own row finds nothing, so it has no picture.

**Not touched:** the flush-bottom reading in `src/fitMeasure.ts` (BACKLOG 179); the two nightly browser flakes (OPEN
177); TypeScript 7 (OPEN 148); a touch that starts on the strip (BACKLOG 182).

**The delivery proof (2026-12-21, commit 63b34a7).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1, Vite 8.4.2, Playwright 1.66.0 and TypeScript 5.9.3, got version 0.66.8 from
the tag. In both, `docs/DELIVERY.md` is in the installed package and holds the section above, `dist/scrollStrip.js` is
present; both typecheck under `--strict` (NodeNext) a file that imports `ScrollBox` and `useFitScale` from
`@seasonal/kit/react` and `checkServerBuild` and `headCommit` from `@seasonal/kit/testing`, and a runtime import prints
the version and the three functions; npm reports no vulnerability. CI on the merge commit was green (run 50748670987).

## v0.66.9 for the games (2026-12-22, K205)

**Visible:** a swipe that starts on a list's "More below" strip scrolls that list exactly with the finger, as a swipe on
its rows does, and stops where the finger leaves it (nothing moves after the finger is up). Until now it moved nothing
in Chromium at the display scales of the owner's windows (1.5 and 2). And no blank band stands under a large card above
"More below": where the band under the last whole row is as high as the row it hides or higher, the list is not cut
(Mini Games' Seasonal Target round at 390 x 844: the band of 57.3 px under the "Wait 1 s" button is gone, the ranking
card starts right under it). A wheel step over the strip and over the rows is the same distance (measured, nothing
changed there). No screen's fit scale changes with this release.

**Causes, found in the code and removed (not patched):**

- A touch on a scroll box's border (the strip, a cut band) goes to nobody in Chromium at a display scale of 1.5 or 2,
  as the wheel did (v0.66.8). `src/scrollStrip.ts` carries the swipe now: the box follows the finger from the point
  where the browser's own touch slop (15 px, which a swipe on the rows loses as well: 150 px of finger give 135 of
  scroll) is used up, so strip and rows move alike; only a first move that is cancelable can be taken, so the swipe is
  taken from the first move; a sideways swipe, a second finger and a box that does not scroll are left to the browser.
  The touch target may be an element in the strip's first pixels (the browser retargets a touch to a control near
  it: Cases' SVG `rect`, Mini Games' cell, select and button), so the box's descendants count. Nothing is written after
  the finger is up.
- Firefox and WebKit scroll the strip natively and report the wheel's `deltaY` undivided; the first build of the carry
  moved the box a second time there (150 against 100 over rows at scale 1.5 in the nightly browsers run 50914973833).
  The carry runs only in Chromium (`'userAgentData' in navigator`).
- The band's limit was two rules (v0.66.8's half of the view, and nothing about the row). One rule now
  (`src/wholeRowsPlan.ts` `footCut`): a cut is made where it is smaller than the first row under it (a heading goes
  with its row and is not counted: Mini Games' ranking, heading 16.8 px, rows of 39 px, band 57.3 px) and no more than
  half of the view. Measured in Mini Games' round-view (677 px box, view 655.8): last whole row ends at 598.6, the
  next row is 39 to 42 px high, the band 57.2 px was allowed by the half-view limit alone; now none.

**What a game does:** nothing.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones, this build against
v0.66.8, the owner's three windows, pictures looked at full size, none written to):

- Checked in Bingo (`seasonal-bingo-royale`) at `fix/owner-answers-2026-12-15` a49c22d: its 11 review screens and three
  crowded-lobby screens (30 bots, not started) at the three windows, 92 boxes. No box differs from v0.66.8 in cut or
  height (the cuts are 0.02 to 35 px, small against the rows they hide). Touch on all 36 strip boxes: the strip swipe
  equals the rows swipe (45 px or the box's end), also with a touch radius of 12 px; nothing moves after the finger is
  up; the page does not scroll; sideways moves nothing; the wheel is equal over rows and strip (v0.66.8 gave 0 for the
  swipe on the strip). The check ran on the build before the last planner change (the heading no longer counts in the
  row the band is compared with); that change can only turn a cut into none and was not measured again in Bingo, where no cut is large;
  seen on both builds: the result screen at 1280 x 630 has a band of 35 px (smaller than a row, so allowed).

- Checked in Mini Games (`seasonal-mini-games`) at `fix/kit-0665` c70a89df: Guess the Number, Safecracker, Seasonal
  Target and Bomb Defusal's result screens at the three windows, 148 boxes probed with touch. The strip swipe equals
  the rows swipe (45 px for 60 of finger) in all but the three 29 and 30 px Safecracker boxes (1 px); nothing moves
  after the finger is up; sideways moves nothing; a wheel of 100 is 100 over rows and strip. Seasonal Target's round at
  390 x 844: the cut of 57.33 px is gone (client height 598 to 655), the ranking card starts under the button, and
  both boxes scroll by touch and wheel. Bomb Defusal's round cannot be shown by the review tool (a bot ends it within
  1.5 s) and Mind Games' match over times out in the game's own spec; they are the game's to add. Seen on both builds
  and not the kit's: Seasonal Target round's second box has its strip under the docked call frame in one run; Guess
  the Number's ranking at 1280 x 630 has a band under two rows (rows of 100 px).
- Checked in Cases (`seasonal-cases`) at `fix/sc-n67` d7a8987: all screens at the three windows, 66 boxes with a
  swipe: 64 give 45 px from the rows and from the strip, nothing moves after the finger is up, and the two others are
  the nested scroller of the 30-registrations screen. A wheel of 100 is equal over rows and strip. 271 of 277 boxes
  have the same cut and height as v0.66.8, the other six differ by random content. Seen on both builds and not
  changed by this release: blank bands under the winners card on the result screen (47 px at 1280 x 630, 80 px at
  1279 x 663), on admin settings (57 px) and on the phone start screen (120 px). They are not a whole-rows cut (no
  `--sk-scroll-cut`) but the heading fold's raised strip (`src/foldHeadings.ts` 147), a rule of its own: BACKLOG 187,
  a question for the owner.
- Checked in the website (`seasonal-entertainment`) at `master` 02c1ab0: it uses none of the kit's scroll box, so it
  has no picture.

**Not touched:** the flush-bottom reading in `src/fitMeasure.ts` (BACKLOG 179); the nightly browsers' `wholeFirst`
load flake and WebKit's Cases fold (OPEN 177); a sticky cell with both offsets read as a top pin only (BACKLOG 186); the heading fold's band (BACKLOG 187);
TypeScript 7 (OPEN 148).

**The delivery proof (2026-12-22, commit e0a914f).** Two scratch consumers, one installed with pnpm and one with npm,
both with `ignore-scripts`, React 19.3.1, Vite 8.4.2, Playwright 1.66.0 and TypeScript 5.9.3, got version 0.66.9 from
the tag. In both, `docs/DELIVERY.md` is in the installed package and holds the section above, `dist/scrollStrip.js` is
present; both typecheck under `--strict` (NodeNext) a file that imports `ScrollBox` and `useFitScale` from
`@seasonal/kit/react` and `checkServerBuild` and `headCommit` from `@seasonal/kit/testing`; npm reports no
vulnerability. CI on the merge commit was green (run 50951688075, CodeQL 50951688126).

## v0.66.10 for the games (2026-12-22, K206)

**Visible:** no blank band above "More below" from the heading fold. A heading that the screen's foot shows whole stays
where it stands, with its first row partly under the strip; until now the whole part (heading and rows) waited below
the fold, which left a band of 20 to 120 px blank above the strip (Cases: the phone's start screen 120 px, the
organiser's result screen 80 px at 1279 x 663; Bingo's spectator round on the phone about 84 px; before, in
v0.65.1, the same fold had a band of up to half the view). Only a heading the foot itself cuts moves below the fold with
its row, as before, so a heading is never shown cut in half. Nothing moves after the user scrolls (K204), and no screen's
fit scale changes.

**Causes, found in the code and removed (not patched):**

- `src/foldHeadings.ts` `foldCut` raised the strip to the top of any part whose heading and first row the foot would cut,
  with a limit of its own (half the view, a sixth where the heading was whole): a second rule beside the whole-rows
  cut's. Measured in Cases (`fix/sc-n67` d7a8987), the raised part's first row is a card of 90 to 91 px, the band 20 to
  53 px: a band smaller than the first row was always the case, so a rule of "the band is smaller than the first row"
  alone (the first reading of the owner decision of 2026-12-22) would have kept every band the decision names and, in
  Mini Games' waiting screens at 390 x 844, made a 131 px band where v0.66.9 had none; it was measured and not kept
  (DECISIONS K206).
- Now one limit for both rules: `bandFits` in `src/wholeRowsPlan.ts` (the band is smaller than the row it hides and no
  more than half the view) is asked by the whole-rows cut and by the fold, which uses it for a heading that the foot cuts.
  The sixth rule and the moving of a part for a cut first row are gone.

**What a game does:** nothing.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones, this build against
v0.66.9, the owner's three windows, pictures looked at full size, none written to):

- Checked in Cases (`seasonal-cases`) at `fix/sc-n67` d7a8987: all review screens, 368 boxes at the three windows,
  light theme (dark at 1280 x 630). Fold changed: the phone's start screen "live" and "ended" (120.4 px band, none now,
  client height 542 to 640: "All shows" and its first row above "More below"), and the organiser's, player's and
  viewer's result screen at 1279 x 663 (86.5 px, none now, client height 397 to 461). Not changed, a heading cut by the
  foot moves below the fold with its row: the result screen at 1280 x 630 (band 25 px) and admin settings at
  1279 x 663 (35 px); each is under the height of its heading. No heading cut in half, no heading alone. The other 328
  boxes are equal; the differing ones carry a different scroll height (random content).
- Checked in Bingo (`seasonal-bingo-royale`) at `fix/owner-answers-2026-12-15` a49c22d: 14 screens at the three
  windows. One fold changed: the spectator's round at 390 x 844 (68.6 px of band, none now: "Patterns this round" and its
  first row stand above "More below"). 83 boxes equal; the phone swipe from the strip equals the swipe on the rows
  (45 px) there.
- Checked in Mini Games (`seasonal-mini-games`) at `fix/kit-0665` a271518f: 28 screens at the three windows. No fold
  changed; the waiting screens at 390 x 844 have none (they would have had 153.6 px with the first reading), and
  Seasonal Target's round at 390 x 844 stays without a cut. Bomb Defusal's round and Mind Games' match over cannot
  be shown by the review tool. One thing was seen once and did not repeat: in the Seasonal Target result at 1280 x 630,
  two rows in "Match standings" stood flush to the foot in one run; the fold of that screen is unchanged, so it is not
  attributed to this release.
- Checked in the website (`seasonal-entertainment`) at `master` 02c1ab0: it uses none of the kit's docked screen or
  scroll box, so it has no picture.

**Not touched:** the flush-bottom reading in `src/fitMeasure.ts` (BACKLOG 179); a sticky cell with both offsets read as
a top pin only (BACKLOG 186); the nightly browsers' `wholeFirst` load flake and WebKit's Cases fold (OPEN 177);
TypeScript 7 (OPEN 148).

**Delivery proof** (2026-12-22, tag v0.66.10, merge commit bf13fc9): scratch consumers installed from the release
tarball, with `ignore-scripts`, with pnpm and with npm (React 19.3.1, Vite 8.4.2, Playwright 1.66.0, TypeScript
5.9.3): both installs, `tsc` and the import of every entry ran green; `npm audit` reported 0 vulnerabilities. CI run
51034755291 and CodeQL run 51034755025 on the merge commit: green.

## v0.66.11 for the games (2026-12-22, K207)

**Visible first:**

- Mind Games' round log (host and player out, after "Joining this round has closed") stands whole in its panel, with
  its "More below", where its first row was half cut.
- Guess The Number's just-in box at 390 x 844 keeps its height whichever way its sign shows (80 px with the sign and 78
  flipped before).
- Bingo's standings box at 390 x 844 no longer changes its height by 22 px when "More below" shows or hides; a played
  7-minute match (spectator and player) has 0 such changes where v0.66.10 had 24 and 27.
- Bingo's result_player at 1280 x 630: nine whole rows, then the pinned own row; row #10 is no longer half over it
  (v0.66.9 and v0.66.10 had it; v0.66.8 did not).
- Bingo's "My matches" rows keep their 24 px where they stood 67 px high (v0.66.8 too).
- A screen that is still over at its floor is never cut flat: Seasonal Target's result at 1280 x 630 at 0.60 had its "Match standings" panel cut 17.6 px at the foot of the game's scroller with no sign; it now scrolls with "More below" and ends with every panel's bottom edge whole above the strip.
- Where the strip would cut a heading in half, the heading moves below the fold with its row and a band smaller than
  the heading is accepted (owner decision of 2026-12-22, written down in DECISIONS K207; the rule itself is v0.66.10's).
- New: a part marked `data-sk-gives-way` is dropped before anything is scaled below 1.

**The new part and how Mini Games uses it:** `data-sk-gives-way` on an element of a fitted screen. `settle` drops the
marked parts, last first, while the screen does not fit at scale 1 (`data-sk-gave-way`, `display: none`), and shows them
again at the next fit. A dropped part counts for nothing in the measure. Mini Games' Mind Games `.mg-winners` is the first
user: shown at 1920 x 1200 at 1.5 (scale 1.5) and dropped at 1280 x 630 and 1279 x 663, where the scales stay 0.77/0.86
and 0.88/1.01 (shown in a scratch clone with the mark on `WinnersPanel`; the game adopts it itself). HANDBOOK "A part
that gives way first".

**Causes, found in the code and removed (not patched):**

- The round log: the box's least height stood inline (99 px) in a wrapper slot of 23 px inside an `overflow: hidden`
  panel; the column is outside the fitted root, so no fit reading sees it (BACKLOG 191, open). `capToSlot`
  (`src/leastRows.ts`) gives the least height the room the panel leaves.
- The box heights: a box whose height follows its content was counted as scrolling whenever a row stood a few px past
  it by a transform; the strip's border then made it 22 px higher. `limited(box)` (`src/scrollLimit.ts`) asks first
  whether anything limits the height, released inside its parent (a column flex's basis; the alignment only in a row
  flex or a grid). Guess The Number's box also held itself scrolling by its own border: the whole-rows fit judges
  again after releasing it.
- The half row over the pin: the band was bigger than the row it hides, so v0.66.9's one band limit left the box
  uncut; above a pinned row it is cut within half the view.
- The stretched rows: `spread` in `src/wholeRowsRoom.ts` filled the room under the last whole row; it is gone.

**What each game does** (owner answers of 2026-12-22):

- Bingo: marks the lines of a lobby match card `data-sk-row`, so the plan cuts between a card's lines (BACKLOG 195; the kit's band rule stays).
- Mini Games: shortens the right column of Seasonal Target's player result (about 42 px too tall at the floor, 0.60 at 1280 x 630); puts the Mind Games log column into the fitted root (BACKLOG 191); may mark the Mind Games winners' board `data-sk-gives-way`.
- Cases: nothing; looks at its own account delete-question at 390 x 844 (a strip in some runs, a 10 px overrun in others, on v0.66.10 too).
- The website: nothing.

**Checked in the real games** (HANDBOOK "Checking a release in the real games"; scratch clones, this build against
v0.66.10 and v0.66.8, the owner's three windows, light theme, pictures looked at full size, none written to):

- Checked in Mini Games (`seasonal-mini-games`) at `fix/kit-0665` 7ad0091e: all review screens, 87 screens x windows.
  Fit scales equal on all but 13, each explained by a same-session run of v0.66.10: Seasonal Target's result and next
  round flip between 0.76/0.94 and 0.60/0.74 on one kit, whichever of the standings' tie order comes up (v0.66.8 four
  runs 0.76, 0.76, 0.76, 0.60; v0.66.10 0.76, 0.76, 0.60, 0.60; this build 0.60/0.74 and, in the earlier run, 0.76/0.94:
  at 0.60 the game's own `.round-result` scroller takes the overflow and the kit shows no sign); Safecracker's result
  screens (0.71/0.79 in an early run, 0.62/0.74 and 0.6 on the phone in the later ones, on v0.66.10 too: the scratch
  content). Mind Games' round log whole (26 px, with the sign, at both desktop windows). No drop is the kit's.
- Checked in Bingo (`seasonal-bingo-royale`) at `fix/owner-answers-2026-12-15` deb19be: all screens at the three
  windows; fit scales identical on v0.66.8, v0.66.10 and this build (player round 0.96/1.05, host running 1.08/1.08,
  spectator round 1.05/1.14, between rounds 0.98/0.98, result_player 0.88/0.88, result_host 1.42/1.50). result_player:
  nine whole rows and the pin, band 56 px, cut 35.34 px at 1280 x 630. lobby rows 24/26/26/26 px. Standings: 0 height
  changes in a 7-minute match, both roles. New there, from the rows no longer stretched: the lobby's first match card
  at 1280 x 630 stands 149 px in sight with its last line cut flat above "More below" (BACKLOG 195, open); v0.66.8 and
  v0.66.10 showed no card there at all.
- Checked in Cases (`seasonal-cases`) at `fix/sc-n67` 3728364: all review screens, 141 light pictures; fit scales equal
  to v0.66.10 in every one. 98 boxes with a strip: none changes its height with the strip. The registration boards now
  end at two whole rows of their own height with blank room under the legend (client 285 to 264, 318 to 264, 297 to
  264, 291 to 222, 297 to 222 px) where the rows were stretched. Not the kit's: the page-level scroll box
  (`docked-main`) cuts text at the foot in both kits (phone start screens and admin inputs); the account
  delete-question at 390 x 844 flips between a strip and a 10 px overrun from run to run on v0.66.10 and this build.
- Checked in the website (`seasonal-entertainment`) at `master`: it uses none of the fit or scroll box parts, so it has
  no picture.

**The floor fix, checked on the screens that can reach the floor** (this build; the owner's three windows; pictures at
full size, top and end state):

- Mini Games: Seasonal Target's result at 1280 x 630 (0.60, four runs; the state comes with the standings' tie order):
  the screen scrolls 40 px in a 373 px scroller with "More below"; at the end the "Match standings" panel's bottom
  edge stands whole above the strip (444.95 against an inner edge of 445.4), the sign gone. At 1279 x 663 the screen is
  0.74 and fits, no strip. All 87 screens x windows: fit scales equal to the build before, but Seasonal Target's
  tie-order flip, Safecracker's scratch content (the same on v0.66.10 in the same session) and Mind Games' 0.01.
  Safecracker's result at 390 x 844 (0.6): "More below", the page goes on.
- Cases: 141 light pictures, fit scales equal to the build before; every picture with a root at 0.6 (start
  registration-30-full at both desktop windows, player-registration-yours, stage organiser-opening at 390 x 844):
  every scroller's last child whole above its strip at the end (gap 0 to +33 px, one 0.6 px), the sign gone, except
  "All shows" at 1280 x 630, where its own list goes on and the sign stays, as it should. Nothing cut flat; the
  stage's spotlight and shadow shapes are cut by the scroller (decoration, not content).
- Bingo: no screen reaches the floor (the lowest scale is 0.88), so no new picture; the build's other changes were
  checked above.

**Not touched:** the flush-bottom reading in `src/fitMeasure.ts` (BACKLOG 179); the docked column the fit does not read
(BACKLOG 191); TypeScript 7 (OPEN 148).
