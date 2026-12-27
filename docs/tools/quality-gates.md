# The five code-quality gates

The manual of `tools/gate.mjs` (owner decision of 2026-12-27, K269 and K272). Five tools look for faults a test does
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

The base is judged by **this tree's rules**: the five config files (`CONFIGS` in `tools/gate.mjs`) are copied over the
base checkout and its `node_modules` is this tree's. So a rule added in the change does not flag the whole stock as new,
and a pull request that only changes a rule is judged by it on both sides. None of the tools has a baseline mode that
does this (a key that survives moved lines, against a second checkout), so none is used.

The jobs are not required checks of `master`'s branch protection (that is set on GitHub, not in the repository); a red
gate is a reason not to merge, as for `ops`.

## By hand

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

The games' templates (`docs/templates/knip.yml`, `static.yml`, `dependency-cruiser.cjs`) are unchanged: each game takes
the gates with its own adoption.
