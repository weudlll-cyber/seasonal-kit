# Security pass

The results of each security pass over the kit, newest first. Each pass names its tools with
their versions, the commands, every finding with its verdict, and what was fixed. Adapted from
Mini Games' `docs/security-pass.md` (at `93ed780`) to a library: no server, no web pages of its
own, so no web scan; the scans are those of CI, run over the whole history and the lockfile.

A pass is due before each minor or major release (docs/RELEASING.md) and after any change to the
delivery (docs/DELIVERY.md).

## What a pass covers

| Scan                         | Tool                                            | Command                                                                               |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (the image CI uses)             | `gitleaks git /repo --log-opts="--all" --redact`                                      |
| Dependencies                 | osv-scanner 2.7.0 (the image CI uses)           | `osv-scanner scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml`         |
| Code                         | CodeQL (javascript-typescript, CI)              | `.github/workflows/codeql.yml`; results in the repository's code scanning alerts      |
| Install behaviour            | the pin in `package.json`                       | a scratch consumer installs the tag with scripts off and builds (docs/DELIVERY.md)    |
| Package contents             | `git ls-tree` of the tag against `package.json` | only the folders in `"files"`, `LICENSE`, `README.md` and `package.json` reach a game |
| Frame messages and redirects | review against the rules below, and the tests   | `src/*.test.ts` for the chat link, the call link and the sign-in helpers              |

## The message layers (since v0.3.0)

The chat embed (`src/chatEmbed.ts`) and the call view (`src/callView.ts`) talk to a website
frame through one link (`src/frameMessages.ts`). These rules hold, and each one has a test that
fails if it breaks:

- **Origin checks, both ways.**
  - A message is handed on only if four checks pass: `event.origin` is the frame's origin,
    `event.source` is that frame's own window, the data is a plain object, and its `source` is
    the frame's (`seasonal-chat` or `seasonal-call`).
  - The page posts only to that frame, with the frame's origin as `targetOrigin`. It never uses
    `'*'`.
  - The origin is checked when the link is made: `'*'`, `'null'`, a path or a trailing slash
    throws, so a typo cannot widen the check.
  - The website's own frames are on the page's origin, which is the default.
- **No secrets.**
  - The page sends only flags (`visible`, `mute`, `collapse`) and a theme name.
  - Each outgoing message is rebuilt from its own fields, so nothing else the caller put on the
    object rides along. The `source` is set last and cannot be overridden.
  - The kit reads no token, key or message text, and the website's frames send none.
- **Unexpected messages are ignored, silently.** That covers:
  - another origin or window, the other frame's `source`, data that is no object;
  - an unknown `type`, including inherited names such as `toString`;
  - a field of the wrong type or range (negative or fractional counts, an infinite size, a
    status or reason outside the contract);
  - an error code that is not a short lower-case word;
  - a call view's `ready` for another call than the one linked.

  Extra fields are dropped. Nothing is logged and nothing throws, so a hostile page or frame
  learns nothing from a rejection.

- **The worst a valid message can do** is set a badge count, a height, or the call view's
  state. Every `ready` makes the page answer once, and only to its own frame.
- **Nothing is framed by the kit.** It builds the chat's address (relative, on this site) but no
  element. It builds no call address at all until the site's `/embed/call/<id>` page exists
  (BACKLOG 8), and `connectCall` needs a valid call id.
- **Sign-in redirects stay on this site.** `websiteSignInHref`, `websiteLoginHref` and
  `signInAgain` throw for a route that is not a path on this site (`//host`, a backslash, a
  scheme, and since v0.9.1 any space, tab or newline, which the URL parser drops: audit
  2026-11-22). `signInAgainAfter` ignores such a header value, so a response cannot send the page
  elsewhere.

## Passes

The first pass below covers every change from `v0.68.0` to the branch `release/v0.69.0` (the 49 commits of
`v0.68.0..HEAD` that `next/v0.69.0` holds, up to the release's code head); the second every change from `v0.67.6` to
`release/v0.68.0` (137 commits); the third every change from `v0.66.7` to `v0.67.6` (75 commits, the tags v0.66.8 to
v0.66.11 and v0.67.0 to v0.67.6); no earlier entry exists for them. A pass for a later tag starts at `v0.69.0`.

### 2026-12-30 — v0.68.0 to v0.69.0 (branch `release/v0.69.0`)

| Scan                         | Tool and command                                                                                                  | Result                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (the CI image, by digest), `gitleaks git /repo --log-opts="--all" --redact`                       | 895 commits scanned, no leaks.                                                      |
| Dependencies                 | osv-scanner 2.7.0 (the CI image, by digest), `scan source --config=osv-scanner.toml --lockfile=…`                 | 416 packages, no issues. `pnpm audit --audit-level high`: no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                                                                                    | Read on the pull requests before each push (all green) and on the release's own PR. |
| The changes                  | review of the diff `v0.68.0..HEAD` by the author: `src` (60 files), `.github`, `scripts`, `tools`, `package.json` | No finding in this range; the points read are below.                                |

**Read:**

- **Runtime source.** One new part reaches a game's bundle: `CrashScreen` and `CrashBoundary` (`src/react`). They hold
  no `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `postMessage`, storage, cookie or network call: the message and the
  foot are React children, rendered as text; the reload is `window.location.reload()` or the project's own function;
  `onError` hands the error to the project and the kit sends nothing. `PhaseStrip` and `StartCard` changed a mark
  (`data-sk-volatile`), a fixed attribute with no value.
- **Test tools** (`src/testing`, never in a game's bundle). The new `capture`, `compareTakes` and `compareTakesCommand`
  write only below the folder they were given, every file name through `within` (a path that leaves the folder is
  refused); their environment variables (`SK_COMPARE_GAME`, `SK_COMPARE_SIDE`, `SK_PLAY_PORT`, `SK_PLAY_AGAINST`,
  `SK_PLAY_BY`, the sweep's `SK_SWEEP_*`) are read on the machine that runs the tool and reach no command line, no
  shell and no markup. The recorder (`playRecorder`, `recording`, K319) writes `recordings/<screen>@<window>-<hash>.json`
  where the screen and window parts are reduced to letters, digits, `.`, `_` and `-` and the hash is hexadecimal; it
  replaces the names a game gave with "Player N" and refuses a value that looks like a secret, a key or an address by its
  path, never printing the value, so a run's public artifact holds no name and no secret the game's own reader gave it
  (HANDBOOK requires made-up data in a demo match). `probeBase` reads boxes and writes nothing to the page.
- **Dependencies.** Development only: `fast-check` 5.0.1 (a major, tests), `knip` 6.58.0, `typescript-eslint` 8.77.0,
  `vite` 8.4.6, pnpm 12.31.0 (`packageManager`, version and hash together). No runtime dependency, no install script;
  the lockfile's 416 packages have no known advisory.
- **Workflows.** Every `uses:` is a full SHA or the local action `playwright-cache` (pinned `actions/cache` inside it);
  no `pull_request_target`, no new secret, no new write permission. Each `${{ … }}` in a `run:` block of the changed
  workflows (`ci.yml`, `play.yml`, `sweep.yml`, `browsers.yml`) is first an `env:` value; the others stand in `if:`,
  `with:` and `name:`. The artifact name of `play.yml` is a hash of the call's inputs cut to 8 hexadecimal digits and the
  job index, so a caller's text never reaches it. The decision step of the nightly play result reads two files and
  an exit code.
- **Delivery.** The package now also ships `tools/gate.mjs`, `gateKeys.mjs`, `gateSettings.mjs`, `newFindings.mjs` and
  the `docs/templates` of the gates (the `sk-gate` bin). They start the gate tools with `spawnSync` on the node
  binary and a path, no shell; they are text files and run only when a game calls them, not on install.

Not a finding, kept: the bench's recordings carry what the game's reader gave, so a game that puts a real name in a
field the reader does not list in `names` sees it in the artifact; the recorder cannot know it (ADOPT-v0.69.0).

### 2026-12-27 — v0.67.6 to v0.68.0 (branch `release/v0.68.0`)

| Scan                         | Tool and command                                                                                      | Result                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (the CI image, by digest), `gitleaks git /repo --log-opts="--all" --redact`           | 774 commits scanned, no leaks.                                                        |
| Dependencies                 | osv-scanner 2.7.0 (the CI image, by digest), `scan source --config=osv-scanner.toml --lockfile=…`     | 371 packages, no issues. `pnpm audit --audit-level high`: no known vulnerabilities.   |
| Code                         | CodeQL (javascript-typescript)                                                                        | Read on the pull requests before each merge (all green) and on the release's own PR.  |
| The changes                  | review of the diff `v0.67.6..HEAD` by the author: `src` (295 files), `.github`, `ops`, `package.json` | No finding in this range; the cosign finding of the last pass is fixed in it (below). |

**Read:**

- **Runtime source.** The new parts (`ActionButton`, `Banner`, `Confirm`, `HelpButton`, `HelpPanel`, `LoadState`,
  `Messages`, the hooks `useAction` and `useLoad`, `helpContent`) hold no `innerHTML`, `insertAdjacent*`, `eval`,
  `new Function`, `postMessage`, cookie, storage, `window.open` or dynamic `import`: a text a game gives is rendered
  by React as text. The help panel is portalled into the docked layer and takes the game's strings only.
- **Server entry.** `addressForm` (`storedAddress`, `rateLimitKey`) decides what is an address with `node:net`'s `isIP`
  and writes the canonical form through the URL parser; text that is no address gives `null` and nothing is stored.
  `recoveryCodes` now compares the keyed hash alone (`timingSafeEqual`); the plain SHA-256 lookup is removed, so a code
  stored under it no longer signs in (decided, K27 ends). `guardedFetch` sends a `Uint8Array` body whole and refuses
  other kinds (a `FetchRefused`). `keyMap` bounds the key map of the limiter and the brake (cap, idle forgetting).
  `localPath.ts` is `isLocalPath`, the check that was internal, now exported; its tests are new.
- **Client entry.** `createApiClient` has a timeout (`AbortSignal.timeout`, 10 s by default), so a call without an
  answer ends as `ApiError`. The chat frame takes a theme change as a message (`useViewTheme`), posted only to the
  frame's own window and origin as before; both call frames take one `sandbox` string (`frameSandbox.ts`), unchanged.
- **Dependencies.** No dependency was added or changed; the two minimatch overrides of `pnpm-workspace.yaml` are
  gone and the lockfile holds minimatch 11.0.19 alone. No runtime dependency, no install script.
- **Workflows.** Every `uses:` is a full SHA or the local setup action (now with an input `cache`, `false` for the
  scheduled and manual runs, so no cache one run saves reaches another). `scan-test.yml` is removed; the release
  workflow pins QEMU and BuildKit by tag and digest (audit 01-14). No `pull_request_target`, no new secret.
- **Delivery.** `ops/lib/image.sh` keeps the cosign 3.1.7 checksums fixed in the last pass (read back from the
  release's `cosign_checksums.txt`: amd64 `51c91de4…`, arm64 `c84ae4e7…`). `admin restore` asks once; the backup
  restore refuses a link or a folder under a name it knows (audit 03-1); the "Coming soon" switch answers 403
  unless the Host is the machine's own name (audit 11-7).
- **A defect found by a test, not a security finding:** `ScrollBox` dropped the release of a caller's ref callback, so
  the observers of `useScrollTabStop` stayed on a box that was gone (fixed in this range, CHANGELOG "Fixed").

Left, not a finding of this range: the command guard lets `env -i git push --force` and similar wrapper forms pass,
and `.claude/settings.json` has no `gh pr merge` entry (audit 01-1, 01-2, 01-7, BACKLOG 275 (a)); they are the
owner's, with the settings.

### 2026-12-26 — v0.66.7 to v0.67.6 (branch `night/kit-docs`)

| Scan                         | Tool and command                                                                                         | Result                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Secrets in the whole history | gitleaks 8.30.1 (the CI image), `gitleaks git /repo --log-opts="--all" --redact`                         | 721 commits scanned, no leaks.                                                                   |
| Dependencies                 | osv-scanner 2.7.0 (the CI image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml`      | 371 packages, no issues. One dev dependency added (`dependency-cruiser` 18.9.1); no runtime one. |
| Code                         | CodeQL (javascript-typescript)                                                                           | Read on the pull requests before each merge.                                                     |
| The changes                  | review of the diff `v0.66.7..v0.67.6` by the author: `src` (107 files), `.github`, `ops`, `package.json` | One finding (F1, below), fixed; no other.                                                        |

**Read:**

- **Runtime source.** No new sink: the added lines hold no `innerHTML`, `insertAdjacent*`, `eval`, `new Function`,
  `postMessage`, `fetch`, cookie, storage, `location`, `window.open` or dynamic `import`. What the new code writes to the
  page is the kit's own: `data-sk-gave-way`, the `sk-scroll-box` class, a `--fit` read, style properties of a measured
  box set and put back (`foldRoom`), a `min-height` in pixels (`leastRows`), `--sk-places-min`, and the tab-stop mark of
  `useScrollTabStop`. Each value is a number the kit measured; nothing from a member or a game reaches markup or rule text.
  The `theme` rewrite (one state per page, `useSyncExternalStore`) takes no new input. `localPath.ts` changed a comment
  only; `serverBuild.ts` exports a type.
- **Dependencies.** `package.json` has devDependency bumps and `dependency-cruiser`; the pnpm override for `minimatch`
  moved to 11.0.19. No runtime dependency, no install script. `packageManager` is pnpm 12.30.1.
- **Workflows.** `mutation.yml` is new: `workflow_dispatch` only, `contents: read`, actions pinned by SHA,
  `--ignore-scripts`, Stryker added for the run only, `persist-credentials: false`. `static.yml` gained the Trivy
  step; `codeql-action` is v4.39.7; the test image runs `apk upgrade`; `release-image.yml` changed a comment.
- **Delivery.** `ops/lib/image.sh` moved cosign to 3.1.7.

| #   | Finding                                                                                                                                                                                                                                                                                               | Verdict                                                                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | The cosign bump (`d0316fb`) changed `SK_COSIGN_VERSION` to 3.1.7 but not the two SHA-256 values, which were those of 3.1.6. The installer checks the download against them, so it refused the 3.1.7 binary (failed closed; no unverified binary ran). Renovate's PR text says to change them by hand. | Fixed on `night/kit-security` (`d120f8e`): the values now are the lines for `cosign-linux-amd64` and `cosign-linux-arm64` in the release's `cosign_checksums.txt`, read from GitHub. Invisible; no file of a live branch. |

Left for the owner, not a finding of this range: `release-image.yml` builds with `mirror.gcr.io/tonistiigi/binfmt:latest`
and `buildkit:buildx-stable-1`, both moving tags (audit 01-14, BACKLOG 271).

### 2026-12-19 — before v0.66.7 (branch `fix/v0.66.7`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the change reads and sets attributes the kit already owns (`data-sk-own-shown`, `data-sk-fit-scale`) on the
page's own elements for the length of one measurement, and restores them in a `finally`. No text from a member, no
URL and no network reaches it; nothing is written to the page as markup.

### 2026-12-18 — before v0.66.6 (branch `fix/v0.66.6`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the change is one CSS rule (`box-shadow` takes `var(--sk-own-pin-shadow, …)` before the kit's cover). The
token is a game's own style value, set in its own style sheet; no script reads or writes it and nothing from a
member reaches it. A document moved into `docs/notes/` (the repair audit's report) holds text only.

### 2026-12-18 — before v0.66.5 (branch `fix/v0.66.5`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit page's value is now written through the CSS object model into a rule the kit's own style sheet
declares (`CSSStyleRule.style.setProperty` with a number the kit measured); the constructed sheet it replaces was
refused by WebKit under `style-src 'self'`, so the page needs no `unsafe-inline` and no nonce. `leastRows` reads
sizes and positions and writes one length. The pin's rule is CSS only. Nothing from a game or a member reaches
markup or a rule's text.

### 2026-12-18 — before v0.66.4 (branch `fix/v0.66.4`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit now watches `document.head` for style-sheet changes and listens for a `sk-refit` event on the
document; both only start a refit and read no data from the event or the sheet. The fold writes padding on the
page's elements with numbers the kit measured and puts them back. `usePinFit` writes one fixed attribute
(`data-sk-pin`) and reads sizes. Nothing from a game or a member reaches markup or a rule's text.

### 2026-12-18 — before v0.66.3 (branch `fix/v0.66.3`)

| Scan                         | Tool and command                                  | Result                                                   |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                                |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; the `vite` peer floor is 8.3.7. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.               |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.                   |

**Read:** the fit gives a box 2 px more padding for one layout to ask whether its height follows its content, and
puts it back at once; it reads parts' computed margins. The package now also ships `docs/DELIVERY.md`, a text file.
Nothing reads or writes outside the page.

### 2026-12-18 — before v0.66.2 (branch `fix/v0.66.2`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit sends an event of its own to elements that carry the kit's least height and reads their widths;
the count line writes a number as text content. Nothing reads or writes outside the page.

### 2026-12-17 — before v0.66.1 (branch `fix/v0.66.1`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit keeps one more weak set of elements; the drawing box reads one more height and listens for the
window's size. Nothing is written to the page and no data leaves it.

### 2026-12-17 — before v0.66.0 (branch `feat/drawing-box`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the part writes one attribute with no value and `--sk-draw-least`, a number of px the game's own code
gave; it reads the element's size and `--fit`. Its event carries no data, and the fit bounds what it asks for, so
a least height that answers each fit cannot run without end (found in the Cases trial, tested).

### 2026-12-17 — before v0.65.0 (branch `fix/v0.65.0`, PR #189)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | `analyze` green on the pull request.               |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the new parts write inline styles with numbers the kit measured, fixed `data-sk-…` marks and
`--sk-bar-bottom` in px; the count line's text is the game's own template with a number put in, written as
`textContent`. Nothing from a game or a member reaches markup or a rule's text.

### 2026-12-15 — before v0.64.2 (branch `fix/v0.64.2`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | `analyze` green on the pull request.               |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit reads sizes and styles and writes custom properties and `data-sk-…` marks with numbers the kit
computed; a mutation observer keeps one answer per part and reads nothing from a member. The dock's need is one
number in px. Nothing from a game or a member reaches a rule's text.

### 2026-12-15 — before v0.64.1 (branch `fix/v0.64.1`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | `analyze` green on the pull request.               |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit's search and measuring read sizes and write the one custom property `--fit` with a number the
kit computed; nothing from a game or a member reaches a rule's text. `sk-after-fit` is one static CSS rule.

### 2026-12-15 — before v0.64.0 (branch `fix/v0.64.0`, PR #178)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | `analyze` green on the pull request.               |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the page's fit is written into one rule of the kit's own style sheet and into `data-sk-fit-page`, both
from a number the kit computed (at least 1); nothing from a game or a member reaches the rule's text.
`useLongWords` sets one attribute with no value. `buildStamp` now also runs `git status --porcelain` in the
build's folder, with fixed arguments and no shell, and only marks the commit `-dirty`; the status' text is not
kept. The played match writes its pictures under its own folder with names it numbers itself. The new in-page
checks of the probe read sizes and styles and change nothing; a game's text reaches the report only through the
same escaping as before.

### 2026-12-13 — before v0.63.0 (branch `fix/v0.63.0`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | One high finding on the pull request, fixed.       |
| The changes                  | review of the diff by the author                  | No further finding; the points read are below.     |

**CodeQL:** the comparison table escaped a `|` of a game's text but not a backslash before it, so a finding's text
could break its row in `compare.md`. Both are escaped now, with a test (1c4f528). **Read:** sk-play now keeps
`history/<branch>.json` in its own folder: the branch name, read from the checkout's `.git`, has every character but
letters, digits, `.`, `_` and `-` replaced before it names the file, and a new run still deletes only inside a folder
that carries sk-play's marker or is empty. The scroll floor sets one fixed attribute; the fit's new reads are sizes.
Nothing from a game or a member reaches an attribute, a style or a command.

### 2026-12-12 — before v0.61.0 (branch `feat/v0.61.0`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** `playMatch` deletes a folder only when it carries sk-play's marker or is empty, and refuses any other
(tested); every text a game's page gives the report (element names, phases, roles) is HTML-escaped, pictures are
`data:` URIs and the page has no script. The reusable workflow `play.yml` has `contents: read` only, needs no
secret, hands its inputs to the shell as variables (never as text inside a command) and keeps its artifacts one
day. The caller's `command` and `start` run as the caller wrote them, in the caller's own checkout. The
repositories are public, so a run's pictures can be downloaded by anyone with a GitHub account: HANDBOOK
requires made-up names and data in a demo match.

### 2026-12-10 — before v0.60.2 (branch `kit/v0.60.2`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the measure turns a part's own inline style off for a moment and puts back exactly what it read (name,
value, priority); nothing from a game's text, a member or a request reaches an attribute or a style. The probe's
new box (a span with a fixed `font-size`) is removed at once. sk-compare's pixel ratio is a number from the kit's
own size list, sent to the browser's own protocol on the tool's machine; no input from a game or a member.

### 2026-12-10 — before v0.60.1 (branch `kit/v0.60.1`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the header's growth sets `--sk-bar-scale` on the header from numbers the kit computed itself
(`--sk-fit-page`, `--fit`, the ceiling, clamped and halved); the new `sk-fit-page` event carries no data.
Nothing from a game's text, a member or a request reaches an attribute or a style.

### 2026-12-09 — before v0.60.0 (branch `kit/v0.60.0`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the fit sets fixed attribute values (`data-sk-fit` is `fit` or `scroll`) and numbers it computed
itself (`--fit`, `--sk-fit-page`) on elements the page already holds; nothing from a game's text, a member or a
request reaches an attribute or a style. The 1 rem gauge is a fixed `span` with a fixed style string, removed
with the last watcher. The sweep workflow's new `fit` job has the same read-only permissions, pinned actions and
no cache as the sweep's, and takes no input.

### 2026-12-09 — before v0.59.0 (branch `kit/v0.59.0`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the marks on `<html>` are fixed attribute names with no value or one of two fixed words, set from
the window's size and the computed root font size, nothing from a game or a member; the `sk-root-font` listener
reads no event detail. The CSS change moves rules from media queries to attribute selectors and adds none.

### 2026-12-09 — before v0.58.0 (branch `kit/v0.58.0`)

| Scan                         | Tool and command                                  | Result                                             |
| ---------------------------- | ------------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                          |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.         |
| The changes                  | review of the diff by the author                  | No finding; the points read are below.             |

**Read:** the chat's `view` message carries one of two fixed words and goes only to the chat frame's own
origin (`postMessage` with a target origin, as `visible` does), nothing from a game or a member; the stand-in's
figure header is a code made from fixed seeds, sent only by the test stand-in, and the server reads it as
before (`parseFigure` refuses anything but a valid code); `BackToCall`'s `callLabel` is a React text child,
escaped; the cheer pose is one more word from a fixed list and the arms' turns are numbers from the kit's table;
the root's `data-sk-view` is one of two fixed words; sk-compare deletes only folders that carry its own marker,
under its own root, and refuses a run that would copy nothing before it clones; the new workflow
(`static.yml`) has `contents: read`, only the schedule and a manual start, no secret and no write, every
`uses:` a full SHA, and each tool is pinned and installed for its run. The probe changes are test tools and
reach no game's bundle.

### 2026-12-07 — before v0.57.0 (branch `feat/player-figure`, PR #155)

| Scan                         | Tool and command                                  | Result                                                |
| ---------------------------- | ------------------------------------------------- | ----------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                             |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities.    |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.            |
| The changes                  | a fresh, independent reviewer, reading the diff   | No high or medium finding; three low ones, two fixed. |

**Read by an independent reviewer** (`git diff origin/master...HEAD` of the figure's `src` files,
`src/react/Figure.tsx` and `src/server/identity.ts`; nothing run). Checked and fine: `parseFigure`
refuses anything but a string of the exact length before its anchored pattern, so a long or
repeated `X-Acting-User-Figure` costs nothing, and it never throws; the identity path cannot throw
on the header and is unchanged for a member without it; ids are only table lookups; the data URL
is `encodeURIComponent`-encoded, so the SVG cannot leave the `src`; React escapes `alt`,
`className` and the size; there is no `dangerouslySetInnerHTML`. **Fixed before the merge** (each
needs a hostile object from the game's own code; the SVG runs no script inside an `<img>`): a spec
whose getter answered differently on a second read could put text into the code and so into the
pattern and rim ids (the spec is now read once into a checked copy of numbers, `checkedFigure`,
and only that copy is drawn); a `view` object whose `toString` changed passed the key check and
was written into `data-sk-view` (the view must now be a string). **Left as it is:**
`figureSvg(spec, undefined)` throws a `TypeError` rather than a `RangeError`; nothing reaches the
string.

### 2026-12-07 — before v0.56.0 (branch `feat/v0.56.0`)

| Scan                         | Tool and command                                  | Result                                                                                   |
| ---------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                                                                |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | One devDependency added (knip 6.49.0, pinned, past pnpm's release-age gate); none found. |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.                                               |
| The changes                  | review of the diff by the author                  | No finding.                                                                              |

**Read** (the four new or changed workflows): every input and event value reaches a `run:` block only
through `env` (`changes.yml`'s `docs`, `not-docs`, `image`, `base`, `event.before`; the sweep's
`checks`, still checked against its list); every job reads only (`contents: read`) and keeps the
token off the disk (`persist-credentials: false`), so `changes.yml` cannot fetch a private caller's
base and then runs every job (fails closed); no new workflow has a `pull_request_target`, a secret
or a write. knip runs only on a schedule or by hand, with `--ignore-scripts` installs. The prose-list
CSS and the sweep's process-wide count have no security reach.

### 2026-12-02 — before v0.48.0 (branch `feat/v0.48`)

| Scan                         | Tool and command                                  | Result                                                    |
| ---------------------------- | ------------------------------------------------- | --------------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI            | No leaks.                                                 |
| Dependencies                 | osv-scanner (CI), `pnpm audit --audit-level high` | No dependency was added; no known vulnerabilities.        |
| Code                         | CodeQL (javascript-typescript)                    | Read on the pull request before the merge.                |
| The changes                  | a fresh, independent reviewer, reading the diff   | No high finding; one medium and several low, fixed below. |

**Read by an independent reviewer** (workflows, the installer lines of the ops bundle, the rest).
Checked and fine: a dry run has no path to log in, push, sign or tag (each such step is off by
`inputs.dry_run`, `push` is false, the expression appears only in `if:` and `with:`, never in a
`run:` block); the archive is checked against the pin before it is unpacked, from a mode-0600
temporary file; `--proto`, `--proto-redir` and `--tlsv1.2` are right; the Renovate rule, the CSS and
`BackLink` have no security reach. **Fixed before the merge:** the dry run's proof could pass
without looking (a refused read of a private package answers 404): a control listing of the
owner's packages answers 400 to a job token (tried in CI), so the limit is written down and the
protection is that the dry run has no push step, tested on the workflow's text; its tag check could not detect anything (the
workflows hold `contents: read`), so it is gone and the claim is the permission test's; its
concurrency group no longer uses the pull request's branch name; the image name is validated as one
line before it reaches `$GITHUB_ENV`; the installer lines accept the loopback only as
`http://127.0.0.1:<port>` (a glob had let `127.0.0.1:1@host` through), refuse a pin that is not one
64-digit checksum (`sha256sum -c` skips a malformed line), give up after two minutes and a
megabyte, and remove the download if the unpack folder cannot be made.
**Left as it is:** the dry run's caller still grants `packages: write` and `id-token: write`,
because the called job asks for them (a caller cannot give less than the job needs, and a game's
dry run must not need a different block than its release); a same-repository pull request can edit
the workflow, as any author with write access can.

### 2026-12-02 — before v0.47.0 (branch `feat/v0.47`)

| Scan                         | Tool and command                                | Result                                            |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI          | No leaks.                                         |
| Dependencies                 | osv-scanner (CI)                                | No dependency was added.                          |
| Code                         | CodeQL (javascript-typescript)                  | Read on the pull request before the merge.        |
| The changes                  | a fresh, independent reviewer, reading the diff | No high or medium finding; two small ones, fixed. |

**Read by an independent reviewer** (`git diff origin/master...HEAD` of `src`, `css`, `showcase`,
`tests`, `.github` and `renovate.json`; no test or browser run). Checked and fine: the `theme`
message goes through the same checked link as before (origin, window and `source` checked, never
`'*'`, only its two fields), and the frame's sandbox, `allow` and address building did not change;
`scan.yml` has no event expression in a `run` block, fails closed where a ZAP report is missing or
the exit code is unknown, and lets a warning of ZAP hide no finding of Trivy; the tests start a
shell only on scripts taken from the repository's own workflow; the cosign manager reads only the
version, the two checksums stay pinned by hand and the PR text says so; the selectors that
`axeFinder` asks the page about go in as data, never as source; `ScrollBox` has no `innerHTML`.
**Fixed before the merge:** the stand-in's call frame took any value of a `theme` message into
`data-sk-theme` (it now takes `light`, `dark` or `auto`), and a frame's link stayed in its ref after
its effect had closed it (it is set to null then).

### 2026-12-01 — before v0.44.0 (branch `feat/v0.44`)

| Scan                         | Tool and command                       | Result                                     |
| ---------------------------- | -------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                       | One new advisory, fixed (below).           |
| Code                         | CodeQL (javascript-typescript)         | Read on the pull request before the merge. |

**The advisory.** osv-scanner stopped the pull request at GHSA-ghv9-86vm-4v8m (`cross-spawn`
7.0.6, 9.2, published that day). Development only, through ESLint, whose range allows the fix:
the lockfile now names 7.1.2. No dependency was added.

**Read by the session that wrote it.** Two style rules and one rule of the probe: no input is read
and nothing new runs. The new in-page function takes no argument from a game and uses nothing
imported.

### 2026-11-30 — before v0.43.0 (branch `feat/v0.43`)

| Scan                         | Tool and command                                | Result                                     |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI          | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                  | Read on the pull request before the merge. |
| The changes                  | a fresh, independent reviewer, reading the diff | One low security finding, fixed.           |

**Read by an independent reviewer** (`git diff 7c6c990..HEAD` of `src`, `css`, `showcase`, `tests`,
`docs/templates` and `renovate.json`; no test or browser run). The selectors `axeFinder` asks the
page about go in as an argument, never as source. Fixed before the merge, all in the sweep's
workflow template or the floors: a run started on a branch swept `master` when its input was left
as filled; a branch's code could write the package cache that `master`'s runs restore (the template
now keeps none); its report could stay empty without the HTML reporter; a floor with an empty list
of sizes was left out of a narrowed walk instead of stopping it. Left as decided: a walk with
`sizes` of its own leaves a floor of other sizes out also where a game uses its own list for its
full walk.

### 2026-11-30 — before v0.42.0 (branch `feat/v0.42`)

| Scan                         | Tool and command                                | Result                                     |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI          | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                  | Read on the pull request before the merge. |
| The changes                  | a fresh, independent reviewer, reading the diff | No security finding.                       |

**Read by an independent reviewer** (`git diff 1516907..HEAD` of `src`, `css`, `showcase` and
`tests`; no test or browser run). What a game declares reaches the injected source only as JSON
literals and is used only as selectors; its decision numbers are checked before anything is
injected; `sk-root-font` carries a number alone. Three defects, fixed before the merge: any box
clipped away by `clip-path` counted as text for screen readers, whatever its size (`fit.ts`); an
inline element's own box in a tight first line was still reported (`probe.ts`); a floor a component
sets for itself was not read (`probeText.ts`). Left as decided: below a line height of 1, letters a
box really cuts within the ascent's allowance are not reported.

### 2026-11-28 — before v0.41.0 (branch `feat/v0.41`)

| Scan                         | Tool and command                                | Result                                     |
| ---------------------------- | ----------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI          | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                  | Read on the pull request before the merge. |
| The changes                  | a fresh, independent reviewer, reading the diff | No security finding.                       |

**Read by an independent reviewer** (`git diff 01b77f4..HEAD` of `src`, `css`, `showcase` and
`tests`; no test or browser run). Selectors and declared overlaps still reach the injected source as
JSON literals; the new in-page functions use nothing imported; the count's `pointer-events` change is
set on the elements and put back in the same run; no sandbox, referrer or frame-message rule
changed. Two defects, both fixed before the merge: a call slot left collapsed in a window then made
lower kept the 48 px column (`css/call.css`), and a faded-out layer that takes no pointer counted as
covering (`probeRules.ts`). Noted: a sweep with `fonts` of its own without 16 px has no dark look,
as the default walk's dark looks are at 16 px (K128).

### 2026-11-27 — before v0.40.0, the local preview among the changes (branch `feat/v0.40`)

| Scan                         | Tool and command                            | Result                                             |
| ---------------------------- | ------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI      | No leaks.                                          |
| Dependencies                 | osv-scanner (CI)                            | No dependency was added.                           |
| Code                         | CodeQL (javascript-typescript)              | Read on the pull request before the merge.         |
| The preview                  | `src/testing/preview.test.ts` on real ports | Loopback only; the secret appears in no line said. |

**Read by the session that wrote it.** `sk-preview` listens on 127.0.0.1 only and accepts only an
app on this computer, so the identity headers and the secret go to no other machine. The secret
comes from a named environment variable, never from an argument, and is never printed. The test
member has no e-mail address. Whoever can reach the port on this computer can be signed in as that
member: the preview is for the owner's own computer, runs until stopped, and the game behind it
should use a database of its own (K125). It must never run on a server.

### 2026-11-27 — before v0.39.0 (branch `fix/v0.38-findings`)

| Scan                         | Tool and command                                      | Result                                          |
| ---------------------------- | ----------------------------------------------------- | ----------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                | No leaks.                                       |
| Dependencies                 | osv-scanner (CI)                                      | No dependency was added.                        |
| Code                         | CodeQL (javascript-typescript)                        | Read on the pull request before the merge.      |
| The ops paths                | `ops/test/admin.test.sh`, `image.test.sh`; ShellCheck | The new refusals and the install's checks held. |

**Read by the session that wrote it.** `sk_cosign_install` runs as root: it fetches over https
only (TLS 1.2 or later) from the release's own address, runs nothing before the SHA-256 pinned in
the kit matches, and leaves nothing behind otherwise. The pin is the checksum the release
publishes, read on 2026-11-27; the release's own signature of that file was not verified here. The
commit asked of `cosign` is checked to be 40 hex digits, so nothing else reaches its command line.
A restore now runs the game's secret writer before it compares: it writes the server's current
keys where a restore reads them, as a backup does. The declared overlaps go into a test's page as
a JSON literal.

### 2026-11-27 — before v0.38.0, the sweep's setup and floors (branch `feat/sweep-setup-floors`)

| Scan                         | Tool and command                       | Result                                     |
| ---------------------------- | -------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                       | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)         | Read on the pull request before the merge. |

**Read by the session that wrote it.** Test tools only, in a game's own browser tests. A floor's
selector goes into the injected source as a JSON string literal, so it cannot add code. `setup` is
the test's own function.

### 2026-11-27 — before v0.37.0, the shared call's slot (branch `feat/shared-call-slot`)

| Scan                         | Tool and command                       | Result                                     |
| ---------------------------- | -------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                       | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)         | Read on the pull request before the merge. |

**Read by the session that wrote it,** against the website's sender at `f8f2cdf`. The frame is a
path on the game's own origin (a path elsewhere throws), sandboxed as the linked call's, allowing
`autoplay; fullscreen` only. Its messages are checked for origin, window and `source`; a call id is
a positive safe integer before it goes into the "Back to the call" link. The game sends the view a
flag and nothing else.

### 2026-11-27 — before v0.36.0 (branch `fix/v0.34-findings`)

| Scan                         | Tool and command                                       | Result                                                    |
| ---------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                 | No leaks.                                                 |
| Dependencies                 | osv-scanner (CI)                                       | No dependency was added.                                  |
| Code                         | CodeQL (javascript-typescript)                         | Read on the pull request before the merge.                |
| The admin and restore paths  | `ops/test/admin.test.sh`, `backup.test.sh`; ShellCheck | A failed restore starts the app; status writes no secret. |

**Read by the session that wrote it.** A rollback now writes a file beside its place and renames
it: the copy keeps the kept file's mode and owner, and nothing new is made readable. The failed
restore runs the game's own start command, which a successful restore runs too. The stand-in's
new options are test tools. The probe's functions are put into a test's page as source text, as
before, from the kit's own modules only.

### 2026-11-26 — before v0.35.0 (branch `feat/production-parts`)

| Scan                         | Tool and command                              | Result                                             |
| ---------------------------- | --------------------------------------------- | -------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI        | No leaks.                                          |
| Dependencies                 | osv-scanner (CI)                              | No dependency was added.                           |
| Code                         | CodeQL (javascript-typescript)                | Read on the pull request before the merge.         |
| The new workflows            | tests/workflows.test.ts; proof runs on GitHub | Pinned actions and images; no input in a run line. |

**Read by the session that wrote it.** The scan takes a caller's `start` command and runs it on
the runner: the caller's own workflow, with a read-only token and no secret. Inputs reach scripts
as variables. The release workflow writes packages and takes the signing identity, only on a tag;
it holds no key. A signature proves which workflow ran in which repository, not that the code is
good: who may push a tag in a project may release its image. Keyless signatures are public in
Sigstore's log, also for a private image. `sk_image_verify` checks the exact digest it prints.

### 2026-11-26 — before v0.34.0, the base components and header looks (branch `feat/base-components`)

| Scan                         | Tool and command                                           | Result                                     |
| ---------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                           | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge. |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).      |

Stylesheets and one class on a link: no input is read and nothing new runs.

### 2026-11-26 — before v0.34.0, the fixes (branch `fix/minigames-findings`)

| Scan                         | Tool and command                       | Result                                     |
| ---------------------------- | -------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                       | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)         | Read on the pull request before the merge. |

**Read by the session that wrote it.** The owner role's `TEMPORARY` adds nothing it could not
already do with `CREATE`; `PUBLIC` and the app role get neither. The secrets folder comes from the
game's own root-owned settings and goes to the restore as one quoted argument; a differing file
still stops it before anything changes. A frame source on plain http is matched whole against five
local host forms, so a look-alike host is refused (tested). `retry` sends a write twice only when
the game says so for a refusal, never after no answer. The contrast guard treats what it cannot
work out as a finding.

### 2026-11-26 — before v0.33.0 (branch `fix/bingo-findings`)

| Scan                         | Tool and command                                           | Result                                     |
| ---------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                           | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge. |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).      |

**Read by the session that wrote it.** The restore: the secret files are compared before the app
is stopped and copied after the database and volumes; a file changed between the two would be
overwritten, a window that needs write access to the secrets folder during a restore. The brake:
a key holds at most `limit` slots, attempts under way included, and the map's bound counts those
keys too; an attempt that is never ended ages out with the window, so a route's lost call cannot
brake a key for longer. A sign-in that does not call `reserve` still lets parallel guesses
through (CHANGELOG, migration). A restore without `--secrets-to` still only names the secrets.

### 2026-11-26 — before v0.32.0 (branch `feat/ops-db-roles`)

| Scan                         | Tool and command                                           | Result                                                                              |
| ---------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                                                           |
| Dependencies                 | osv-scanner (CI)                                           | `pg` and `@types/pg` 8.23.1 added, development only (the test); no runtime package. |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge.                                          |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).                                               |

**Read by the session that wrote it** (SQL built from settings): names and passwords are checked
against plain forms before they enter any statement; the passwords travel on standard input only
and are never printed. Proven on a real PostgreSQL 17.

### 2026-11-26 — before v0.31.0 (branch `feat/ops-hardening`)

| Scan                         | Tool and command                                           | Result                                     |
| ---------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                           | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge. |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).      |

Test code only: it reads an object and runs nothing. The database's capabilities were measured in
throw-away containers (a fresh volume: first start and restart); an upgrade over existing data was
not measured.

### 2026-11-26 — before v0.30.0 (branch `feat/ops-host-baseline`)

| Scan                         | Tool and command                                           | Result                                     |
| ---------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                           | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge. |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).      |

**Read by the session that wrote it** (it changes a server): SSH ports come from `sshd -T`, never
assumed, and are allowed before the firewall is on; the SSH configuration is only read; nothing is
removed or upgraded. Proven with stand-ins only: a rehearsal on a real Ubuntu 24.04 server is each
game's adoption.

### 2026-11-26 — before v0.29.0 (branch `feat/ops-admin`, PR #76)

| Scan                         | Tool and command                                           | Result                                     |
| ---------------------------- | ---------------------------------------------------------- | ------------------------------------------ |
| Secrets in the whole history | gitleaks in the pre-commit hook and CI                     | No leaks.                                  |
| Dependencies                 | osv-scanner (CI)                                           | No dependency was added.                   |
| Code                         | CodeQL (javascript-typescript)                             | Read on the pull request before the merge. |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true` | Proven on the tag (docs/DELIVERY.md).      |

**Read by the session that wrote it** (it removes data): the environment name is a plain word before
it becomes part of a path; the game's folders must be two names deep; uninstall asks for the name,
refuses unknown options and keeps the backups unless asked; every `rm -rf` has a guarded variable.
Proven with stand-ins; a rehearsal on a real server is each game's adoption.

### 2026-11-26 — before v0.28.0 (branch `feat/checks-icons-link-operator`, PR #74)

| Scan                         | Tool and command                                                                                  | Result                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 173 commits scanned.                      |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 258 packages. No dependency was added. |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on the pull request before the merge.          |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true`                                        | Proven on the tag (docs/DELIVERY.md).               |

**Read by the session that wrote them:** `ops/lib/operator.sh` reads its file as text and never
runs it, accepts only a plain address and says it only in "using … from …"; the four icon files
carry no script, event handler or outside address. No finding.

### 2026-11-26 — before v0.27.0 (branch `fix/cases-findings`, PR #72)

| Scan                         | Tool and command                                                                                  | Result                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 164 commits scanned.                      |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 258 packages. No dependency was added. |
| Code                         | CodeQL (javascript-typescript)                                                                    | No open alert on the pull request's merge ref.      |
| Install behaviour            | pnpm and npm, scratch consumers with `ignore-scripts=true`                                        | Proven on the tag (docs/DELIVERY.md).               |

**Review of the new relaxations** (by the session that wrote them, not an independent reader):
`localOrigins`, `crossOrigin`, the frame source with a path, the cookie's path and the units' path.

1. **Medium, fixed:** `guardedFetch` used Node's shared connection pool, so a socket opened by any
   caller to the same host and port, for example to a local origin, could carry a guarded call
   without the guarded lookup. Every call now opens its own connection, with a test that fails
   without it.
2. Kept as designed: a local origin's name is trusted to resolve anywhere (it comes from the
   server's configuration); `allowedHosts` and the redirect refusal hold for it too.
3. Kept as designed: a named cross-origin write passes without the same-site checks, so the game's
   own token or the route's own origin list remains its second layer.

### 2026-11-23 — before v0.11.0 (branch `night/2026-11-23`)

| Scan                         | Tool and command                                                                                  | Result                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 69 commits scanned.                          |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 262 packages. No dependency was added.    |
| Code                         | CodeQL (javascript-typescript)                                                                    | `analyze` green on every push to the release PR (#24). |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.11.0 (docs/DELIVERY.md).          |

**The independent review.** The brief named pieces 6 and 7, the two server parts that take
outside input: the season feed reader and the rate limiter with a rule read per request. A
fresh reviewer read only their code, tests and the feed's contract. It found nothing high, two
medium and several low. Each was checked against the code and fixed, with a test that fails
without its fix:

1. **Medium:** the 64 KiB cap did not bound memory. A body without a length was read whole
   first. The body is now counted in bytes as it streams, and cancelled past 64 KiB.
2. **Medium:** the limiter kept the caller's rule object. A fixed rule changed in place, or the
   same object broken by an admin, skipped the check, and `limit: Infinity` lifted the limit.
   Each rule is now read once into a frozen copy, checked, and only the copy is kept.
3. **Low:**
   - A refused answer's body is now cancelled, never left open.
   - The reader has its own timer over the whole read, so a wrapper that drops the signal still
     times out.
   - A redirected answer is refused.
   - Overlapping reads now share one request.
   - The reader's options must be whole milliseconds.
   - A clock that gives no finite time makes the answer stale.
   - Impossible dates (`02-30`) and days are refused, as are out-of-order halving days and more
     than 64 of them.
   - A window must be 1 ms or more, whole, so no denormal window can lock a key out.
   - A source that gives `null` fails as a broken rule.
4. **Low, not new:** a key's length is not bounded. The limiter's header now says that games
   pass short, normalised keys.

The sign-in, recovery-code and TOTP logic is unchanged.

### 2026-11-22 — before v0.10.0, focus and API (branch `night/2026-11-22-v0.10`)

| Scan                         | Tool and command                                                                                  | Result                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 47 commits scanned.                                                                         |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues. No dependency was added.                                                                   |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on the release PR (docs/NIGHT-2026-11-22b.md).                                                   |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | After the tag (docs/RELEASING.md step 7); the owner looks at the focus-ring screens before the merge. |
| The changed parts            | an independent review (a fresh agent given only the diff, AUTH.md and GAME-INTEGRATION §2–§4)     | No high finding; 1 medium, 3 low. Each checked against the code; all four fixed.                      |

The diff reviewed: the server's type rename and the recovery-code header, the dev tools'
options object, `MenuFold`, `ChatDock`, `useDisclosure` and the contrast script. The server's
sign-in and recovery-code logic is unchanged.

1. **Medium:** `MenuFold` closed on a blur to nowhere. Safari focuses no link or button on a tap,
   so tapping a second item in the phone menu closed it before the tap landed. **Fixed:** only a
   focus that moves to a known element outside closes it; presses outside stay the pointerdown
   listener's. Tested.
2. **Low:** the header-background check skipped stops it could not read (`rgba()`, 8-digit hex,
   names). **Fixed:** every stop must parse, or the check throws. Tested.
3. **Low:** checking the stops alone missed a blend darker than both ends. **Fixed:** 15 points
   between each two stops are checked too. Tested.
4. **Low:** the chat sheet took the focus when a resize brought back the phone layout with the
   sheet open. **Fixed:** only the opening moves the focus. Tested.

The reviewer also asked for tests of the new rules, which were outside the diff it was given;
they are in `src/react/header.test.tsx`, `src/react/dock.test.tsx`, `src/react/shell.test.tsx`,
`tests/contrast.test.ts` and `tests/focus-and-targets.test.ts`.

### 2026-11-21 — before v0.9.0, the header, dev tools and recovery key (branch `feat/v0.9.0`, PR #16)

| Scan                         | Tool and command                                                                                  | Result                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 35 commits scanned.                                                                               |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 262 packages. No dependency was added.                                                         |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on PR #16 and after the merge (docs/NIGHT-2026-11-22.md).                                              |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.9.0, after it is cut (docs/DELIVERY.md).                                               |
| The dev tools and the codes  | an independent review (a fresh agent given only the diff, AUTH.md and GAME-INTEGRATION §2–§4)     | No high finding; 5 medium, 7 low. Each was checked against the code; the list below says what became of it. |

The review's findings:

1. **Medium:** the header claimed AUTH.md's rule for the separate key, but AUTH.md keeps plain
   SHA-256. **Fixed:** the header names K20 as a departure from AUTH.md. The text the website's
   AUTH.md would need is in PR #16.
2. **Medium:** legacy SHA-256 codes stay brute-forceable from a leak, and plantable by whoever
   can write the table, until used or replaced. **Kept by D4**, documented in the header and
   the CHANGELOG. On 2026-11-22 the owner decided that legacy codes stay valid with no end date
   (K27).
3. **Low:** weak keys accepted. **Fixed:** the key must be bytes, not one byte repeated.
4. **Low:** a wrong-length stored hash hid a bad key. **Fixed:** the key is checked first.
5. **Medium:** `devStubPlugin` saw relative imports only. **Fixed** for absolute imports. Package
   names, `paths` aliases and `#imports` are documented as not seen; both games import their
   dev modules relatively, and the bundle scan is the backstop.
6. **Medium:** no kit marker for a server bundle. **Fixed:** `DEV_SIGN_IN_MARKER` is in
   `KIT_DEV_MARKERS`.
7. **Low:** a g or y regex matches every other time. **Fixed:** both functions throw on one.
8. **Low:** an unanchored load pattern let any text through. **Fixed:** the whole name must
   match, at most 64 characters.
9. **Low:** `Dirent.parentPath` needs Node 20.12. **Not a defect:** `engines` is Node ≥ 22.
10. **Low:** a rejected dev sign-in was an unhandled rejection. **Fixed:** it shows an alert.

The review's other points were "no defect" (timing and encoding, prototype keys, the contract)
or test gaps, now filled by the fixes' tests.

A second fresh review ran on the fixed diff, given the same material. It found no high
finding, 1 medium and 5 low. Each was checked:

1. **Medium:** nothing tied `KIT_DEV_MARKERS` to what `DevSignIn` renders. **Fixed:** a test
   renders the open menu and expects every client marker in it.
2. **Medium-low:** the plugin's comment said "resolved file", but it tests the import's path as
   written. **Fixed:** the header says so, and that the pattern must match how the game writes
   the import (with `.js`, as NodeNext requires and both games do).
3. **Low:** the body's `as` could be inherited. **Fixed:** only an own `as` counts.
4. **Low:** the kit does not refuse to run the dev sign-in in production itself.
   **Not changed:** the game's dev switch and the stub are the contract, as in both games
   today. A `NODE_ENV` guard could break a game's dev or e2e setups; noted for the audit.
5. **Low:** the stored-hash check counted elements, not bytes. **Fixed:** `byteLength`.
6. **Low:** `parentPath` again. **Not a defect** (Node ≥ 22).

With these fixes nothing confirmed is open: A2 and A5 are clean.

### 2026-11-21 — before v0.8.0, the server entry (branch `feat/server-auth`, PR #13)

| Scan                         | Tool and command                                                                                                                     | Result                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                                                                  | No leaks. 30 commits with a patch scanned (42 commits in all refs, merges included).  |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml`                                    | No issues. No dependency was added: the entry uses only `node:crypto` and `node:net`. |
| Code                         | CodeQL (javascript-typescript)                                                                                                       | Read on PR #13 and after the merge (docs/NIGHT-2026-11-21.md).                        |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                                                            | Proven on the tag v0.8.0, after it is cut (docs/DELIVERY.md).                         |
| Independent review           | three separate review agents that did not write the code, each given only the diff, GAME-INTEGRATION §2–§4 and the website's AUTH.md | See below: every confirmed finding fixed; the third verdict clean.                    |

**Review 1** (on the first version): 3 medium and 7 low findings, all confirmed.

| Finding (severity)                                                                                                               | Fix                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A blank or bad CIDR prefix (`127.0.0.1/`) read as /0, trusting every peer (medium)                                               | the prefix must be 1–3 digits within 32 or 128, else the list throws                  |
| Node joins a repeated header with ", ": an injected `Roles: admin` became `game_admin`, a doubled guest header a member (medium) | the role must be exactly one of member, organiser, admin; a guest header fails closed |
| An empty base32 text decoded to a 0-byte TOTP key (medium)                                                                       | a secret under 16 bytes is refused by `base32Decode`, `hotp` and `matchingStep`       |
| Dot segments (`..`, `%2e%2e`) in `next` left the base path (low)                                                                 | refused in `next` and in the base path                                                |
| The limiter's map had no bound; `Infinity` broke the rule (low)                                                                  | `maxKeys`, strict rule checks, a clock going back drains nothing                      |
| A missing steps header was not marked (low)                                                                                      | marked `bad`                                                                          |
| A user id with leading zeros or beyond a safe integer (low)                                                                      | a positive safe integer without leading zeros                                         |
| An async listener's rejection escaped `SessionEnds` (low)                                                                        | awaited and reported                                                                  |
| Mixed-case header names never matched (low)                                                                                      | compared in lower case                                                                |
| `mappedRoles` did not say it adds to `player` (info)                                                                             | said so                                                                               |

**Review 2** (on the fixed version, a new agent): 1 medium and 6 low findings.

| Finding (severity)                                                                 | Fix                                                                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| A full limiter scanned 100 000 keys for every new key (medium, from the first fix) | a full map is scanned at most once a tenth of the window; a newcomer is refused without a scan in between |
| `SessionEnds.end` could reject unawaited and end the process (low)                 | it never rejects; failures go to the game's `onError`                                                     |
| A step icon could name any route of the site (low)                                 | exactly `/media/step-icons/<32 hex>.webp`, the contract's form                                            |
| The otpauth link wrote `+` for spaces (low)                                        | `%20`                                                                                                     |
| Ten recovery codes were not guaranteed distinct (low)                              | drawn until ten differ                                                                                    |
| A `NaN` clock poisoned a bucket (low)                                              | a time that is not finite touches no bucket                                                               |
| The website name could be cut inside a surrogate pair (low)                        | never                                                                                                     |

**Review 3** (a new agent): **VERDICT: CLEAN**. No finding of medium or higher; 5 low ones, fixed.

| Finding (severity)                                      | Fix                                                                                    |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `next` with `%2f`, `%5c` or `%00` in its path (low)     | refused                                                                                |
| An async `onError` that rejects (low)                   | caught                                                                                 |
| A listener that never settles keeps `end` pending (low) | documented: routes call `void ends.end(ids)`; every listener has heard the ids already |
| TOTP threw at a `NaN` or pre-first-step time (low)      | matches nothing                                                                        |
| An empty guest header was read as no guest (low)        | a guest                                                                                |

Not changed, recorded:

- **Recovery codes** are unsalted SHA-256 of about 40 bits, as AUTH.md specifies. A leaked
  database could be brute-forced offline. An HMAC with a server key would be a change to the
  contract, so it needs the owner's word.
- **Names arrive as Node decodes header values, latin1.** If the website ever allows non-ASCII
  usernames, the game decodes them first. That is a question for the website's owner.
- **The account key is (website origin, user id)** per §3. The game adds the origin; the identity
  carries only the id.

### 2026-11-21 — before v0.7.0 (branch `feat/showcase`, PR #12)

| Scan                         | Tool and command                                                                                  | Result                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 25 commits with a patch scanned (36 commits in all refs, merges included).                                                                                  |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues. New, both devDependencies pinned as Mini Games pins them: `@playwright/test` 1.64.1, `@axe-core/playwright` 4.13.0. Neither reaches a game.                |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on PR #12 and after the merge (docs/NIGHT-2026-11-21.md).                                                                                                        |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.7.0, after it is cut (docs/DELIVERY.md). Playwright's browser is installed by hand (`pnpm exec playwright install`), never by an install script. |
| Package contents             | `"files"` against the new folders                                                                 | `showcase/` and `playwright.config.ts` are outside `"files"`. The screens are git-ignored and never uploaded by CI.                                                   |
| Accessibility                | axe (WCAG 2.0–2.2 A, AA) in the showcase, 20 screens                                              | No serious or critical violation.                                                                                                                                     |

No finding, so nothing was fixed. The two defects the showcase found (the dock's height on a
phone, the result's rows) were layout, not security.

### 2026-11-21 — before v0.6.0 (branch `feat/game-bar`, PR #11)

| Scan                         | Tool and command                                                                                  | Result                                                                                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 22 commits with a patch scanned (32 commits in all refs, merges included).                                                                                                            |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues. No dependency was added.                                                                                                                                                             |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on PR #11 and after the merge (docs/NIGHT-2026-11-21.md).                                                                                                                                  |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.6.0, after it is cut (docs/DELIVERY.md).                                                                                                                                   |
| The new parts                | review                                                                                            | Full screen only on a click, never inside another page's frame; a refusal is caught. The focus mark is a bare attribute on `<html>`, removed with the last screen. No message, storage or link. |

No finding, so nothing was fixed.

### 2026-11-21 — before v0.5.0 (branch `feat/frames`, PR #10)

| Scan                         | Tool and command                                                                                  | Result                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 19 commits with a patch scanned (28 commits in all refs, merges included).                                              |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues. No dependency was added.                                                                                               |
| Code                         | CodeQL (javascript-typescript)                                                                    | Read on PR #10 and after the merge (docs/NIGHT-2026-11-21.md).                                                                    |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.5.0, after it is cut (docs/DELIVERY.md).                                                                     |
| The new parts                | review                                                                                            | Both frames render only what the game passes, as React children: no HTML from strings, no link, no frame, no message, no storage. |

No finding, so nothing was fixed.

### 2026-11-21 — before v0.4.0 (branch `feat/screen-blocks`, PR #8)

| Scan                         | Tool and command                                                                                  | Result                                                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 15 commits with a patch scanned (22 commits in all refs, merges included).                                                                                                                                                                    |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 257 packages. New, all devDependencies pinned exactly as both games pin them: react and react-dom 19.3.1, @types/react and @types/react-dom 19.3.0, @testing-library/react 16.3.3, @testing-library/dom 10.4.2. React is an optional peer. |
| Code                         | CodeQL (javascript-typescript)                                                                    | `analyze` and `CodeQL` green on PR #8; the alert list is read after the merge (docs/NIGHT-2026-11-21.md).                                                                                                                                               |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | Proven on the tag v0.4.0, after it is cut (docs/DELIVERY.md).                                                                                                                                                                                           |
| Frame messages and redirects | the rules above                                                                                   | The React chat frame uses only `connectChat`: no listener or post of its own. It always sends `strict-origin`, builds its address only by `chatEmbedUrl` (a path on this site), and links nothing outside a dock. The back link is the fixed `/games`.  |

No finding, so nothing was fixed.

### 2026-11-20 — before v0.3.0 (branch `feat/website-integration`, PR #6)

| Scan                         | Tool and command                                                                                   | Result                                                                                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                                | No leaks. 11 commits with a patch scanned (16 commits in all refs, merges included).                                                                    |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml`  | No issues in 237 packages. No dependency was added.                                                                                                     |
| Code                         | CodeQL (javascript-typescript)                                                                     | `analyze` and the code-scanning check `CodeQL` green on PR #6. The repository's alert list (`gh api …/code-scanning/alerts`) is empty, open and closed. |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                          | The tag v0.3.0 installs with no script; `vite build`, `tsc` and a Vitest test pass (docs/DELIVERY.md).                                                  |
| Package contents             | the installed package                                                                              | `package.json`, `LICENSE`, `README.md`, `browser/`, `css/`, `dist/`, `fonts/`. No source, test or config.                                               |
| Frame messages and redirects | the rules above, against `src/frameMessages.ts`, `chatEmbed.ts`, `callView.ts`, `websiteSignIn.ts` | Every rule holds. Each has a test, and coverage is 100 % of lines, branches and functions.                                                              |

No finding, so nothing was fixed.

### 2026-11-20 — the first pass, before v0.2.0 (branch `feat/fonts`, PR #3)

| Scan                         | Tool and command                                                                                  | Result                                                                                                                                                                               |
| ---------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Secrets in the whole history | gitleaks 8.30.1 (CI's image), `git /repo --log-opts=--all --redact`                               | No leaks. 6 commits with a patch scanned (8 commits in all refs, merges included).                                                                                                   |
| Dependencies                 | osv-scanner 2.7.0 (CI's image), `scan source --config=osv-scanner.toml --lockfile=pnpm-lock.yaml` | No issues in 237 packages. The minimatch override still holds.                                                                                                                       |
| Code                         | CodeQL (javascript-typescript)                                                                    | The `analyze` check and the code-scanning check green on PRs #1 and #2 and on master's merge commits. The alert list itself was not read: `gh api` is not permitted in this session. |
| Install behaviour            | pnpm 12.14.0, scratch consumer with `ignore-scripts=true`                                         | The branch installs with no script. `vite build` emits the five woff2 files; every CSS `url()` resolves (docs/DELIVERY.md).                                                          |
| Package contents             | the installed package                                                                             | `package.json`, `LICENSE`, `README.md`, `browser/`, `css/`, `dist/`, `fonts/` (with its licence note). No source, test or config.                                                    |
| Binary assets                | sha256 of the five woff2 files, compared with the Mini Games, Bingo Royale and website copies     | Byte-identical everywhere (fonts/README.md). The kit's test keeps them so.                                                                                                           |

No finding, so nothing was fixed.

## Checks of the tools themselves

- **2026-11-20, the pre-commit secret scan.** A staged file with a fake AWS key and a fake GitHub
  token went through the hook's first version: lefthook passed `{root}` on literally, Docker
  mounted an empty volume, git in the container failed, and gitleaks reported "no leaks found".
  **Fixed:** `scripts/gitleaks-staged.sh` mounts `git rev-parse --show-toplevel` and allows it as
  a git `safe.directory`. Run again on the same staged file, the hook found the leak and refused
  the commit (exit 1). The probe file was removed and never pushed.
- **2026-11-20, osv-scanner on the first master push.** One finding: GHSA-g3hv-75wg-m249,
  minimatch 10.2.6 (ReDoS in glob patterns, CVSS 6.9), pulled only by typescript-eslint 8.71.2.
  It is not exploitable here: only the repository's own globs, and nothing a game receives. Mini
  Games accepts the same advisory below CVSS 7. The kit fails on any finding, so instead of an
  ignore entry it is **fixed**: an override to 11.0.9, the fixed line ESLint already uses. Lint
  and the tests pass, and osv-scanner finds nothing.
