/**
 * @file   tests/release-version.test.ts
 * @brief  The version in package.json is the latest release of the CHANGELOG and of docs/TAGS.md, and a tag that differs from it is refused (K368).
 *
 * Responsibility: `versionMatchesTag` accepts a tag whose number is the package's `version` and names the reason for every
 *                 other case (another number, a name that is no tag, text that is no JSON). The repository's own files agree on
 *                 every pull request: package.json `version` is the first released heading of CHANGELOG.md and the tag of the
 *                 last line of docs/TAGS.md, so a release cannot be prepared with the bump skipped (v0.69.1 was tagged with
 *                 package.json at 0.69.0; a website's deployment check reads that field).
 * Depends on:     scripts/check-release-version.mjs, package.json, CHANGELOG.md, docs/TAGS.md
 * Source:         new in the kit (K368).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { versionMatchesTag } from '../scripts/check-release-version.mjs';

const text = (path: string): string => readFileSync(path, 'utf8');
const version = (JSON.parse(text('package.json')) as { version: string }).version;

describe('a release tag and package.json (K368)', () => {
  it('accepts the tag of the package’s own version', () => {
    expect(versionMatchesTag('v0.70.0', '{ "version": "0.70.0" }')).toBeUndefined();
  });

  it('refuses a tag whose number is not the package’s, and says which number to set', () => {
    const wrong = versionMatchesTag('v0.69.1', '{ "version": "0.69.0" }');
    expect(wrong).toContain('package.json says 0.69.0');
    expect(wrong).toContain('set "version" to 0.69.1');
  });

  it('refuses a name that is no tag and a package.json that is no JSON', () => {
    expect(versionMatchesTag('0.70.0', '{}')).toContain('is not a tag');
    expect(versionMatchesTag('v0.70', '{}')).toContain('is not a tag');
    expect(versionMatchesTag('v0.70.0', 'not json')).toContain('not JSON');
  });
});

describe('the files that name the latest release (K368)', () => {
  it('has the package’s version as the first released heading of the CHANGELOG', () => {
    const latest = /^## \[(\d+\.\d+\.\d+)\]/m.exec(text('CHANGELOG.md'))?.[1];
    expect(latest).toBe(version);
  });

  it('has the package’s version as the tag of the last line of docs/TAGS.md', () => {
    const rows = text('docs/TAGS.md')
      .split('\n')
      .filter((line) => /^\| v\d+\.\d+\.\d+ /.test(line));
    const last = /^\| (v\d+\.\d+\.\d+) /.exec(rows.at(-1) ?? '')?.[1];
    expect(last).toBe(`v${version}`);
  });
});
