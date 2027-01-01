# Releasing

A version of the kit is an annotated git tag `vX.Y.Z` on a merge commit of `master`. Games pin
it ([DELIVERY.md](DELIVERY.md)). Tags are never moved or deleted.

## Version numbers (semver)

- **Major:** a game must change to take it. That covers a token, class, keyframe or export that
  is removed or renamed, or a changed meaning. Each such change gets a migration note per game in
  the CHANGELOG.
- **Minor:** something new a game can use, or a changed value a game sees, such as a token's
  colour.
- **Patch:** a fix that changes nothing a game relies on.

Before 1.0.0, minor versions may break. Each break is still named in the CHANGELOG.

## Cutting a version

**Before a task's first push, and after every red security job** (K132, as every Seasonal project):
run `pnpm audit --audit-level high`, over all dependencies, development ones included, and fix what
it reports in the same push. It is not a hook: the pre-commit hook stays fast and offline.

1. On the branch that finishes the version:
   - **set `package.json` `"version"` to `X.Y.Z` first** (v0.69.1 was tagged with it still at 0.69.0, K368;
     `tests/release-version.test.ts` fails the pull request while `package.json`, the CHANGELOG's latest
     `## [x.y.z]` and the last line of [TAGS.md](TAGS.md) name different versions);
   - turn the CHANGELOG's "Unreleased" into `## [X.Y.Z] - YYYY-MM-DD`, with its compare link;
   - run `pnpm build` and commit `dist/` (CI fails if it differs from the source);
   - update `docs/BACKLOG.md` and `docs/OPEN.md`;
   - update `docs/HANDBOOK.md` when the release changes a part or a rule a game follows (K51).
2. Before a minor or major version, a security pass ([security-pass.md](security-pass.md)).
3. Open the PR. Every required check must be green: `verify`, `osv-scanner`, `gitleaks`, `docs`,
   `analyze` (CodeQL), `showcase` (DECISIONS K19).
4. **A release that can alter a screen is proven in the games before it is tagged** (K171):
   each game that uses the changed part plays its demo match on the release branch (HANDBOOK "A
   played match proves it"). A docs-only or tool-only release is exempt; the PR says which.
5. **The delivery proof**, in the release's own PR (K171): two scratch consumers outside every
   repository, one installed with pnpm and one with npm (whose peer check is strict), with
   `ignore-scripts=true`, install the branch's last code commit (`#<sha>`), typecheck and test what
   the version added, and are deleted afterwards. The npm one takes a later patch of a peer than
   the kit's own where there is one. Record both in [DELIVERY.md](DELIVERY.md).
6. With the owner's approval, merge with a merge commit (`gh pr merge --merge --delete-branch`),
   so the tag sits on a commit of `master`. Then delete the local branch too; only `master` stays
   on origin.
7. Tag the merge commit and push the tag:

   ```sh
   git fetch origin
   git tag -a vX.Y.Z <merge-commit> -m "vX.Y.Z: <one line>"
   node scripts/check-release-version.mjs vX.Y.Z   # fails if package.json at the tag is not X.Y.Z (K368)
   git push origin vX.Y.Z
   ```

   If the check fails, delete the local tag (`git tag -d vX.Y.Z`) and fix the bump in a pull request before tagging;
   a tag that is pushed is never moved.

   The tag's line in [TAGS.md](TAGS.md) is written in the release's own pull request (since
   v0.56.0, owner decision 2026-12-07: no second pull request only for it), its commit given as
   "merge of #N"; the tag names the hash.

   Attach the ops bundle to the tag's GitHub release (since v0.48.0, docs/OPERATIONS.md "The ops
   bundle"): build it on the tag, check that the checksum is the one the PR's tests used, and
   create the release with both files. Read the checksum back from the published asset.

   ```sh
   bash scripts/ops-bundle.sh vX.Y.Z "$(mktemp -d)"   # note the folder it was given
   gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes "<one line>"      <folder>/seasonal-kit-ops-vX.Y.Z.tar.gz <folder>/seasonal-kit-ops-vX.Y.Z.tar.gz.sha256
   ```

8. **Sweep the branches** (K372): run the workflow `sweep branches` (`gh workflow run sweep-branches.yml -f branches="<names>" -f spent="<name: reason>"`, first with `-f dry_run=true`) for the release's branches that are in master and for picture or spent branches with their reason; it deletes none that is `master`, a renovate head or an open pull request's head, and prints what it deleted and refused.
9. Check CI and CodeQL on the merge commit (`gh run list -R weudlll-cyber/seasonal-kit --branch
master`). Check that `git ls-remote origin` lists only `master` and the tags (and, during an
   unattended night, its sheet branch until the sheet's PR merges).

The one tag not on a merge commit is v0.0.1, the delivery probe on the root commit (07a8484),
cut before master was protected.

A game then moves to the version in its own PR, with the owner's approval (DECISIONS K1).

## Repository settings (DECISIONS K24)

Set on 2026-11-22 through `gh api repos/weudlll-cyber/seasonal-kit/...` and read back the same
day:

| Setting                         | Read back                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Merge methods                   | `allow_merge_commit: true`, `allow_squash_merge: false`, `allow_rebase_merge: false`: every merge leaves the merge commit a tag sits on     |
| Delete the branch after a merge | `delete_branch_on_merge: true`                                                                                                              |
| Release tags                    | ruleset "Release tags" (id 27815939), `target: tag`, `refs/tags/v*`, rules `update` and `deletion`, `enforcement: active`, no bypass actors |
| Vulnerability alerts            | on (`GET …/vulnerability-alerts` answers 204)                                                                                               |
| Wiki and Projects               | `has_wiki: false`, `has_projects: false`: the docs live in this repository                                                                  |
| Actions pinned to commit SHAs   | `sha_pinning_required: true`; every `uses:` in `.github/` was already a full SHA                                                            |

Master's branch protection is DECISIONS K13 and K19. Renovate (`renovate.json`) runs as its
GitHub app, which the owner installed on 2026-11-23; its first PRs were #25 and #26.

## What Renovate updates (since v0.10.1)

- **Dependencies and actions:** the built-in managers, pinned versions and action digests, those
  of the workflow templates in `docs/templates/` included (since v0.43.0).
- **The scanner images:** `OSV_SCANNER_IMAGE`, `GITLEAKS_IMAGE` and `LYCHEE_IMAGE` sit in
  `ci.yml`'s `env:` as `<image>:<tag>@sha256:<digest>`. No built-in manager reads them, so a
  regex manager in `renovate.json` does, on the docker datasource. It updates tag and digest
  together.
- **pnpm:** `packageManager` is `pnpm@<version>+sha512.<hash>`, so the toolchain is pinned to its
  bytes. Renovate updates version and hash together. The hash is the npm tarball's sha512
  (`npm view pnpm@<version> dist.integrity`, base64 to hex).

## What Renovate leaves alone (since v0.11.1)

- **Node** (DECISIONS K38): `engines.node` is `>=22` and `.nvmrc` is `22`, the same major. A
  rule turns off `node` for the npm and nvm managers. Renovate's first PR (#25) had rewritten
  `engines.node` to `v26.13.1` and `.nvmrc` to `v22.23.5`, which contradict each other, and every
  install in CI refused the engine. A Node move is a reviewed PR that changes both files.
- **The peer ranges** (DECISIONS K37): `react` `^19.3.1` and `vite` `^8.3.7` are what a game may
  bring, not what the kit tests with. Renovate updates the kit's own exact devDependencies, never
  a peer on a minor, patch or pin. A new major widens the range (`rangeStrategy: widen`, as in
  `^19.3.1 || ^20.0.0`), so a game on the old major keeps working. Raising a range's floor is a
  reviewed change with a CHANGELOG note per game.

tests/renovate.test.ts fails when a `*_IMAGE` line is not matched, the hash is missing, the Node
rule or the peer rules are removed, `engines` and `.nvmrc` disagree, or a peer is not a caret
range met by the kit's own devDependency.

`renovate.json` was checked with Renovate's own `renovate-config-validator --strict` (44.257.9,
installed once outside the repository, not a dependency) on 2026-11-23. It rejected a rule that
combined `matchUpdateTypes` with `rangeStrategy`, so the widen rule and the off rule are two
rules.
