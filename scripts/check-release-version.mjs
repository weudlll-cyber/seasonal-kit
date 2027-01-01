#!/usr/bin/env node
/**
 * @file   scripts/check-release-version.mjs
 * @brief  Fails when a release tag and the `version` of package.json at the tagged commit differ (K368).
 *
 * Responsibility: `node scripts/check-release-version.mjs vX.Y.Z [ref]` reads package.json as `ref` holds it (default: the
 *                 tag itself) and exits 1 unless its `version` is X.Y.Z. It exists because v0.69.1 was tagged with package.json
 *                 still at 0.69.0, and a website's deployment check reads that field. docs/RELEASING.md runs it between
 *                 `git tag` and `git push origin <tag>`. `versionMatchesTag` is the pure part the test reads
 *                 (tests/release-version.test.ts), and the same test compares package.json with the CHANGELOG's latest release
 *                 and the last line of docs/TAGS.md on every pull request, so the bump cannot be skipped before the tag.
 * Depends on:     node, git
 * Source:         new in the kit (K368).
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const TAG = /^v(\d+\.\d+\.\d+)$/;

/** The answer for a tag and the text of package.json: the reason it is wrong, or `undefined` when it is right. */
export function versionMatchesTag(tag, packageJson) {
  const named = TAG.exec(tag);
  if (named === null) return `"${tag}" is not a tag like v0.70.0.`;
  let version;
  try {
    version = JSON.parse(packageJson).version;
  } catch {
    return 'package.json at that commit is not JSON.';
  }
  return version === named[1]
    ? undefined
    : `the tag is ${tag} but package.json says ${String(version)}: set "version" to ${named[1]}, build, commit and tag again.`;
}

function main(argv) {
  const [tag, ref = tag] = argv;
  if (tag === undefined) {
    process.stderr.write(
      'check-release-version: pass the tag, like v0.70.0, and optionally the ref.\n',
    );
    return 2;
  }
  const text = execFileSync('git', ['show', `${ref}:package.json`], { encoding: 'utf8' });
  const wrong = versionMatchesTag(tag, text);
  if (wrong !== undefined) {
    process.stderr.write(`check-release-version: ${wrong}\n`);
    return 1;
  }
  process.stdout.write(`check-release-version: ${tag} and package.json agree.\n`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  process.exitCode = main(process.argv.slice(2));
