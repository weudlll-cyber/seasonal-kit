# The five code-quality gates

The manual of `tools/gate.mjs`, the package's `sk-gate` command (owner decision of 2026-12-27, K269 and K272; shipped, K300). Five tools look for faults a test does
not: dead code, copies, import cycles, complex or nested code, duplicate and dead style rules. Each is a **gate** of
the pull request and a line of the nightly **stock** report. The HANDBOOK's section "The code-quality gates every
project gets" says why; this page says how they run in the kit.

| Gate        | Tool (pinned, devDependency)                       | Finds                                                     | Rules in                                       |
| ----------- | -------------------------------------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| `knip`      | knip 6.57.0                                        | unused files, exports, dependencies, binaries             | `knip.json`                                    |
| `jscpd`     | jscpd 5.4.3                                        | copied code (8 lines and 70 tokens or more)               | `.jscpd.json`                                  |
| `depcruise` | dependency-cruiser 18.9.1                          | import cycles, the layer rules (server, page, test tools) | `.dependency-cruiser.cjs`                      |
| `sonarjs`   | eslint-plugin-sonarjs 4.2.3                        | complex or deeply nested code, risky patterns             | the `SK_SONARJS=1` block of `eslint.config.js` |
| `stylelint` | stylelint 18.3.0, stylelint-config-standard 41.1.0 | duplicate selectors, duplicate properties, dead rules     | `stylelint.config.js`                          |

## How a change is judged

`ci.yml` has one job `gate` with five runs side by side (`gate knip`, `gate jscpd`, `gate depcruise`,
`gate sonarjs`, `gate stylelint`), on a pull request that changes more than docs. Each checks out the change and the
pull request's base branch (`.base-checkout`), and runs

```
node tools/gate.mjs <gate> --base .base-checkout
```

The script runs the tool on both trees and compares the findings by a **key** (`tools/gateKeys.mjs`): the file, the rule
and the finding's own text, never a line number, so a finding whose lines moved is not new. A copy is keyed by its two
files and a hash of its text without white space; a cycle by the sorted names of its members; a message that names a line
("first used at line 46") is keyed without it. A key counts as often as it occurs, so a second copy of an old finding is
new. `tools/newFindings.mjs` takes the findings of the head that the base has fewer of; the job fails (exit 1) and lists
them. A finding the change removed is not reported, and the stock a gate already has never fails a pull request.

The base is judged by **this tree's rules**: the five config files (`configs` of `sk-gate.json`) are copied over the
base checkout and its `node_modules` is this tree's. So a rule added in the change does not flag the whole stock as new,
and a pull request that only changes a rule is judged by it on both sides. None of the tools has a baseline mode that
does this (a key that survives moved lines, against a second checkout), so none is used.

The jobs are not required checks of `master`'s branch protection (that is set on GitHub, not in the repository); a red
gate is a reason not to merge, as for `ops`.

## By hand

A game calls the same as `pnpm exec sk-gate …`. The command ran nothing when started through the package's link or
shim (the file started itself only where `process.argv[1]` was its own path; K329, Cases and Mini Games): it compares
real paths now, and `tests/gate-bin.test.ts` runs it as a game does.

```
node tools/gate.mjs knip                      # the stock of one gate
node tools/gate.mjs knip --base ../base       # new against a checkout of the base (a throw-away one)
node tools/gate.mjs stock --out gate-stock    # all five: stock.md and stock.json
```

`--base` writes five config files and a link `node_modules` into the folder it is given: never a tree whose files
matter. Exit 0 nothing new, 1 new findings, 2 a tool that cannot run or a wrong call.

## The nightly stock

`quality-stock.yml` runs `node tools/gate.mjs stock` every night (03:53 UTC, the minute of the knip workflow it
replaces) and by hand. The counts are in the run's summary, with the whole list below them; the artifact `gate-stock`
holds `stock.md` (the same) and `stock.json` (`{ gate: [finding, ...] }`), kept 30 days. It never fails for a finding;
it fails where a tool cannot run. Compare two nights' `stock.json` to see what came and went.

## The rules, and why they are set so

**jscpd** looks at `src`, `scripts`, `tools`, `showcase` and `browser`. Its percentage threshold is not used: the gate
decides by new copies, not by a share. It leaves out, each with its reason:

| Ignore                | Reason                                                                            |
| --------------------- | --------------------------------------------------------------------------------- |
| `**/*.test.*`         | tests repeat their setup on purpose (the games' too); a test is no copy to remove |
| `**/dist/**`          | the compiled copy of `src/`, committed: every file would be a copy of itself      |
| `**/node_modules/**`  | other people's code                                                               |
| `showcase/screens/**` | the pictures of a run, git-ignored; never source                                  |

**sonarjs** uses the plugin's recommended rules over `src`, `scripts`, `tools`, `showcase` and `browser`, never over
tests or specs (they nest `describe`s and repeat setup on purpose). No rule is switched off: none conflicts with a
written decision of the kit. The block exists only where `SK_SONARJS=1` is set, so `pnpm lint --max-warnings 0` runs
exactly what it ran before; only `sonarjs/` findings count.

**stylelint** is `stylelint-config-standard` with `no-duplicate-selectors` and `declaration-block-no-duplicate-properties`
(a fallback written first with another value is allowed). Set against the kit's written conventions:

| Rule set                                                                                        | Reason                                                                                         |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `selector-class-pattern`: `sk-name` or `sk-name--modifier` in `css/`; kebab-case in `showcase/` | every shared class is `sk-` prefixed (K31, `tests/prefix.test.ts`) and has BEM-style modifiers |
| the five `*-empty-line-before` rules off                                                        | layout is Prettier's (`pnpm format:check`)                                                     |
| `import-notation` off                                                                           | the kit writes `@import './x.css'`; the string form is the same import                         |
| `property-no-vendor-prefix` off                                                                 | `-webkit-mask` stays for the WebKit the kit supports (`css/seasons.css`)                       |
| `color-hex-length` off                                                                          | the season colours come from the website's master, are compared in CI and never edited by hand |

**knip** and **depcruise** keep the rules they had as nightly reports (`knip.json`, `.dependency-cruiser.cjs`; its rules
are `warn`, and the gate reads the violations, not the exit code).

## What a game takes (since v0.69.0, K300)

A game does not copy the runner. The package ships it: the command **`sk-gate`** (`tools/gate.mjs`, with
`gateKeys.mjs`, `gateSettings.mjs` and `newFindings.mjs`), and the five rule files and the settings file a game starts
from, in `docs/templates/` of the installed package (`node_modules/@seasonal/kit/docs/templates/`). The kit's own jobs run
the same file (`node tools/gate.mjs`, as a package cannot link its own command), and the kit is a project of its own
`sk-gate.json` like any game.

| What a game does                                                                                                                                                | Where                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Adds the tools as devDependencies, pinned exactly: knip, jscpd, dependency-cruiser, eslint, eslint-plugin-sonarjs, stylelint, stylelint-config-standard         | the game's `package.json`; `sk-gate` starts them from its node_modules |
| Copies the five rule files, changes what is its own (folders, ignores, the layer rules), and `sk-gate.json`                                                     | `docs/templates/`: see below                                           |
| Calls `pnpm exec sk-gate <gate> --base .base-checkout` in each pull-request job and `pnpm exec sk-gate stock --out gate-stock` in the nightly one               | the game's workflows, as the kit's `ci.yml` and `quality-stock.yml`    |
| Deletes its own copies of `gate.mjs`, `gateKeys.mjs`, `newFindings.mjs` (Bingo's `tools/kit/`) and the old nightly `knip.yml` and `static.yml` of its templates | in the same change                                                     |

| Template                                  | Becomes                    | A game changes                                                                                  |
| ----------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------- |
| `docs/templates/knip.json`                | `knip.json`                | the workspaces and entry points nothing imports                                                 |
| `docs/templates/jscpd.json`               | `.jscpd.json`              | `path` to its source folders; the ignores stay (and are named, with reasons, in its own manual) |
| `docs/templates/dependency-cruiser.cjs`   | `.dependency-cruiser.cjs`  | the folder patterns of its layer rules                                                          |
| `docs/templates/eslint-sonarjs.config.js` | `eslint-sonarjs.config.js` | `files`; its `eslint.config.js` spreads `sonarjsGate` at the end                                |
| `docs/templates/stylelint.config.js`      | `stylelint.config.js`      | `ignoreFiles` and the rules of the standard config its CSS conventions do not follow            |
| `docs/templates/sk-gate.json`             | `sk-gate.json`             | the settings below                                                                              |

The settings (`tools/gateSettings.mjs`; a key that is not one of these, or a value of the wrong shape, is refused
with the key's name) are what the runner cannot know:

| Key         | Default                                                                                          | Is                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `configs`   | `knip.json`, `.jscpd.json`, `.dependency-cruiser.cjs`, `eslint.config.js`, `stylelint.config.js` | where each of the five rule files is, by gate name (`knip`, `jscpd`, `depcruise`, `eslint`, `stylelint`) |
| `copy`      | `["eslint-sonarjs.config.js"]`                                                                   | files the rule files import: copied over the base checkout where they exist (K330)                       |
| `depcruise` | `["src"]`                                                                                        | the folders dependency-cruiser walks                                                                     |
| `sonarjs`   | `["."]`                                                                                          | the folders ESLint lints for sonarjs (K377): name the ones the sonarjs block judges                      |
| `stylelint` | `["**/*.css"]`                                                                                   | the globs stylelint reads                                                                                |

**`copy` (K330).** A game that starts from the templates has `eslint.config.js` import `./eslint-sonarjs.config.js`. The
base checkout got the five `configs` files only, so its lint stopped at the missing import ("sonarjs could not run in
.base-checkout", Cases). The files of `copy` are copied over the base as well, wherever they exist; a game that put the
sonarjs block into its `eslint.config.js` has no such file and needs nothing.

**`sonarjs` (K377).** The gate keeps only the `sonarjs/` findings, but it runs the game's whole `eslint.config.js`, and with `strictTypeChecked` and `projectService` ESLint builds the type information of every file it is given. A game that lints `.` pays that for its tests, end-to-end specs and tools too, which the sonarjs block never judges. Naming the folders the block's `files` cover (the template: `apps`, `packages`, `scripts`, `tools`) lints only those: the same findings for half the time and memory. A folder that is not in one of the two trees (a change adds or removes one) is left out of that tree's run; none of them there lints the whole tree, as before. Measured on Mini Games' `chore/kit-0.70.0` (head `3ef57add`, base `adc83cf8`) in the kit's gate-probe workflow, Node heap 4096 MB: the whole tree (`eslint .`, the default until now) 1 min 51 s, 4.33 GB resident, 52 findings on the head, 50 on the base, 3 new (run 53211738588); only `apps packages scripts tools`, the folders its sonarjs block judges: 52 s, 2.47 GB, the same 52, 50 and 3 (run 53213125113). One more run, with the typed rules switched off for the judged files, took 1 min 5 s and 4.0 GB and lost 12 findings that need type information (40 on the head, run 53212464046): not taken.

**The time.** The head and the base are run **side by side** (K330), so a gate that lints the whole project with type
information (sonarjs: 433 s of one run on a loaded Windows PC, 65 findings) takes as long as its slower side and not the
sum of both (head and base side by side took 495 s on that PC, against 433 s for one run alone; one after the other
they take the sum, about 870 s). A job's limit is set by the HANDBOOK rule (about twice the measured time, K306): the kit's
`ci.yml` gives the five gate jobs 10 minutes (was 20; the slowest, sonarjs, takes 1m37s on a runner); a game measures its own sonarjs time once and sets twice that.

The command takes `--root <dir>` (the project; default the folder it is called from) and `--config <file>` (the
settings file; default `sk-gate.json` in the root, if there is one) besides `--base` and `--out`. Run from the
project's root it needs no option at all. The games' older templates `docs/templates/knip.yml` and `static.yml` stay
until each game has adopted the gates (BACKLOG 279).
