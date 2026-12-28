/**
 * @file   tests/renovate.test.ts
 * @brief  Renovate sees every pinned version Renovate cannot find by itself: the scanner images
 *         in the workflows' `env:`, and pnpm's hash in `packageManager`.
 *
 * Responsibility: the regex manager in renovate.json matches every `*_IMAGE:` line of
 *                 .github/workflows/, each with its image, tag and sha256 digest, so a new
 *                 image cannot be added that Renovate does not update; `packageManager` names
 *                 pnpm's exact version with its sha512 hash (corepack's form), so the toolchain
 *                 is pinned to the bytes. Audit 2026-11-22 "Noted, not changed" (B6 info).
 *                 Since v0.11.1: Renovate never touches Node (engines `>=22` and .nvmrc `22`
 *                 agree, K38), and its types stay on that major (since v0.42.1); the peers are caret ranges that the kit's own exact
 *                 devDependencies satisfy, widened on a major and never bumped otherwise (K37).
 *                 Since v0.47.0 the cosign pin of ops/lib/image.sh (BACKLOG 89): a regex manager
 *                 reads `SK_COSIGN_VERSION` from cosign's releases, and a rule of its own puts a
 *                 note into the PR that the two checksums are updated by hand (as the website
 *                 does for LiveKit); the note names variables the script really has.
 *                 Since v0.48.0 the rule docs/ADOPTION.md gives a game (BACKLOG 134): the kit is
 *                 in no group and never automerged, and the rule is the last thing a game's
 *                 group rule is followed by; the test reads the JSON block between the doc's
 *                 sk-renovate-kit markers, so the doc cannot drift from what is checked.
 * Source:         new in the kit (v0.10.1); the Node and peer rules since v0.11.1.
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

interface CustomManager {
  readonly customType: string;
  readonly depNameTemplate?: string;
  readonly extractVersionTemplate?: string;
  readonly managerFilePatterns: readonly string[];
  readonly matchStrings: readonly string[];
  readonly datasourceTemplate: string;
}

interface PackageRule {
  readonly matchDepNames?: readonly string[];
  readonly groupName?: string;
  readonly prBodyNotes?: readonly string[];
  readonly matchManagers?: readonly string[];
  readonly matchDepTypes?: readonly string[];
  readonly matchUpdateTypes?: readonly string[];
  readonly rangeStrategy?: string;
  readonly allowedVersions?: string;
  readonly enabled?: boolean;
}

const config = JSON.parse(read('renovate.json')) as {
  customManagers: CustomManager[];
  packageRules: PackageRule[];
};
// Every workflow's text: the scanner images may stand in any of them.
const workflows = readdirSync(new URL('../.github/workflows/', import.meta.url))
  .map((file) => read(`.github/workflows/${file}`))
  .join('\n');
const pkg = JSON.parse(read('package.json')) as {
  version: string;
  packageManager: string;
  engines: { node: string };
  peerDependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const peerRules = config.packageRules.filter((r) => r.matchDepTypes?.includes('peerDependencies'));

// Renovate's `/…/` file pattern as a JS RegExp.
const filePattern = (pattern: string): RegExp => new RegExp(pattern.slice(1, -1));

describe('Renovate and the scanner images', () => {
  const [images] = config.customManagers;

  it('has one regex manager for the workflows, on the docker datasource', () => {
    expect(images?.customType).toBe('regex');
    expect(images?.datasourceTemplate).toBe('docker');
    const patterns = (images?.managerFilePatterns ?? []).map(filePattern);
    for (const file of ['ci.yml', 'scan.yml']) {
      expect(patterns.some((p) => p.test(`.github/workflows/${file}`))).toBe(true);
    }
    expect(patterns.some((p) => p.test('.github/dependabot.yml'))).toBe(false);
  });

  it('matches every *_IMAGE line of the workflows with its image, tag and digest', () => {
    // A pinned image, not a variable a job fills from its inputs.
    const lines = workflows
      .split('\n')
      .filter((l) => /^\s+[A-Z_]+_IMAGE:/.test(l) && !l.includes('${{'));
    expect(lines.length).toBeGreaterThanOrEqual(3);
    const match = new RegExp(images?.matchStrings[0] ?? 'missing');
    for (const line of lines) {
      const groups = match.exec(line)?.groups;
      expect(groups, line).toBeDefined();
      expect(groups?.['depName']).toMatch(/^[\w.-]+(\/[\w.-]+)+$/);
      // `-alpine` is an image's variant, `qemu-` the prefix of binfmt's tags: Renovate's Docker versioning keeps both on updates.
      expect(groups?.['currentValue']).toMatch(/^(qemu-)?v?\d+\.\d+\.\d+(-alpine)?$/);
      expect(groups?.['currentDigest']).toMatch(/^sha256:[a-f0-9]{64}$/);
    }
  });

  it('refuses an image line without a digest', () => {
    const match = new RegExp(images?.matchStrings[0] ?? 'missing');
    expect(match.test('  X_IMAGE: ghcr.io/a/b:v1.0.0')).toBe(false);
  });
});

describe('the Postgres image of the two tests (audit 04-6, 11-12)', () => {
  const manager = config.customManagers.find((m) => m.matchStrings[0]?.includes('/postgres'));
  const files = ['tests/db-roles.integration.test.ts', 'ops/test/backup.test.sh'];

  it('has a regex manager on the docker datasource for exactly those two files', () => {
    expect(manager?.customType).toBe('regex');
    expect(manager?.datasourceTemplate).toBe('docker');
    const patterns = (manager?.managerFilePatterns ?? []).map(filePattern);
    for (const file of files) expect(patterns.some((p) => p.test(file))).toBe(true);
    expect(patterns.some((p) => p.test('ops/test/image.test.sh'))).toBe(false);
  });

  it('matches the one written image of each file, and it is the same image in both', () => {
    const match = new RegExp(manager?.matchStrings[0] ?? 'missing', 'g');
    const found = files.map((file) => [...read(file).matchAll(match)]);
    for (const matches of found) expect(matches).toHaveLength(1);
    const [a, b] = found.map((matches) => matches[0]?.groups);
    expect(a?.['depName']).toMatch(/^mirror\.gcr\.io\/library\/postgres$/);
    expect(a?.['currentDigest']).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(b).toEqual(a);
  });
});

describe('the pinned package manager', () => {
  it('is pnpm at an exact version with its sha512 hash', () => {
    expect(pkg.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+\+sha512\.[a-f0-9]{128}$/);
  });
});

describe('Node, kept by hand (K38)', () => {
  it('is never updated by Renovate, in engines (npm) or in .nvmrc (nvm)', () => {
    const rule = config.packageRules.find((r) => r.matchDepNames?.includes('node'));
    expect(rule?.enabled).toBe(false);
    expect(rule?.matchManagers).toEqual(expect.arrayContaining(['npm', 'nvm']));
    expect(rule?.matchUpdateTypes).toBeUndefined();
  });

  it('lets @types/node onto no other major than the one in engines', () => {
    const major = pkg.engines.node.slice(2);
    const rule = config.packageRules.find((r) => r.matchDepNames?.includes('@types/node'));
    expect(rule?.allowedVersions).toBe(`^${major}.0.0`);
    expect(pkg.devDependencies['@types/node']?.split('.')[0]).toBe(major);
  });

  it('says the same major in engines and .nvmrc', () => {
    expect(pkg.engines.node).toBe('>=22');
    expect(read('.nvmrc').trim()).toBe(pkg.engines.node.slice(2));
  });
});

describe('the peer ranges (K37)', () => {
  it('are caret ranges, each met by the exact devDependency the kit tests with', () => {
    expect(Object.keys(pkg.peerDependencies).sort()).toEqual(['@playwright/test', 'react', 'vite']);
    for (const [name, range] of Object.entries(pkg.peerDependencies)) {
      const floor = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range);
      const own = /^(\d+)\.(\d+)\.(\d+)$/.exec(pkg.devDependencies[name] ?? '');
      expect(floor, `${name} ${range}`).not.toBeNull();
      expect(own, `${name} devDependency`).not.toBeNull();
      // Same major, and minor.patch at or above the range's floor.
      const [lo = [], at = []] = [floor, own].map((m) => (m ?? []).slice(1).map(Number));
      expect(at[0]).toBe(lo[0]);
      const rank = (v: readonly number[]): number => (v[1] ?? 0) * 1e6 + (v[2] ?? 0);
      expect(rank(at)).toBeGreaterThanOrEqual(rank(lo));
    }
  });

  it('are widened on a major and never bumped on a minor, patch or pin', () => {
    expect(peerRules.find((r) => r.rangeStrategy !== undefined)?.rangeStrategy).toBe('widen');
    const off = peerRules.find((r) => r.enabled === false);
    expect(off?.matchUpdateTypes).toEqual(expect.arrayContaining(['minor', 'patch', 'pin']));
    expect(off?.matchUpdateTypes).not.toContain('major');
  });
});

describe('the cosign pin of ops/lib/image.sh (BACKLOG 89)', () => {
  const image = read('ops/lib/image.sh');
  const manager = config.customManagers.find((m) => m.depNameTemplate === 'sigstore/cosign');
  const rule = config.packageRules.find((r) => r.matchDepNames?.includes('sigstore/cosign'));

  it('is read from cosign’s releases by a regex manager that finds the version in the file', () => {
    expect(manager?.customType).toBe('regex');
    expect(manager?.datasourceTemplate).toBe('github-releases');
    expect(manager?.extractVersionTemplate).toBe('^v(?<version>.+)$');
    const patterns = (manager?.managerFilePatterns ?? []).map(filePattern);
    expect(patterns.some((p) => p.test('ops/lib/image.sh'))).toBe(true);
    expect(patterns.some((p) => p.test('ops/lib/backup-core.sh'))).toBe(false);
    const found = new RegExp(manager?.matchStrings[0] ?? 'missing').exec(image)?.groups;
    expect(found?.['currentValue']).toBe(/^SK_COSIGN_VERSION=(.+)$/m.exec(image)?.[1]);
  });

  it('says in the PR that the checksums are changed by hand, naming the script’s own variables', () => {
    const note = (rule?.prBodyNotes ?? []).join(' ');
    for (const name of ['SK_COSIGN_SHA256_AMD64', 'SK_COSIGN_SHA256_ARM64']) {
      expect(image, name).toMatch(new RegExp(`^${name}=[a-f0-9]{64}$`, 'm'));
      expect(note, name).toContain(name);
    }
    expect(note).toContain('cosign_checksums.txt');
    // Its own PR: the checksums decide what a server installs.
    expect(rule?.groupName).toBe('cosign pin');
  });

  it('refuses a version that is not x.y.z', () => {
    expect(new RegExp(manager?.matchStrings[0] ?? 'missing').test('SK_COSIGN_VERSION=latest')).toBe(
      false,
    );
  });
});

describe('the kit’s own workflow pins (owner rule of 2026-12-15)', () => {
  const manager = config.customManagers.find(
    (m) => m.depNameTemplate === 'weudlll-cyber/seasonal-kit',
  );
  const pin = /seasonal-kit\/\.github\/workflows\/[\w-]+\.yml@(v[\d.]+)/g;
  const files = [
    ...readdirSync(new URL('../.github/workflows/', import.meta.url)).map(
      (f) => `.github/workflows/${f}`,
    ),
    ...readdirSync(new URL('../docs/templates/', import.meta.url), { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `docs/templates/${entry.name}`),
    'docs/HANDBOOK.md',
    'docs/OPERATIONS.md',
    'docs/ADOPTION.md',
  ];

  it('is read by a regex manager from the kit’s tags, in workflows, templates and docs', () => {
    expect(manager?.customType).toBe('regex');
    expect(manager?.datasourceTemplate).toBe('github-tags');
    const patterns = (manager?.managerFilePatterns ?? []).map(filePattern);
    for (const file of [
      '.github/workflows/play.yml',
      'docs/HANDBOOK.md',
      'docs/templates/sweep.yml',
    ]) {
      expect(
        patterns.some((p) => p.test(file)),
        file,
      ).toBe(true);
    }
    const found = new RegExp(manager?.matchStrings[0] ?? 'missing').exec(
      'uses: weudlll-cyber/seasonal-kit/.github/workflows/play.yml@v0.61.0',
    );
    expect(found?.groups?.['currentValue']).toBe('v0.61.0');
  });

  it('names the version the kit is at wherever a call stands, so none falls behind', () => {
    for (const file of files) {
      for (const [, tag] of read(file).matchAll(pin)) {
        expect(tag, file).toBe(`v${pkg.version}`);
      }
    }
  });
});

describe('the rule that keeps the kit out of a game’s groups (ADOPTION.md, v0.48.0)', () => {
  const doc = read('docs/ADOPTION.md');
  const block =
    /<!-- sk-renovate-kit:start -->\s*```json\n([\s\S]*?)\n```\s*<!-- sk-renovate-kit:end -->/.exec(
      doc,
    )?.[1];
  const rule = JSON.parse(block ?? '{}') as {
    matchPackageNames?: string[];
    groupName?: string | null;
    automerge?: boolean;
  };

  it('names the kit by its dependency key and by its repository, and leaves every group', () => {
    expect(block, 'the markers and the json block').toBeDefined();
    expect(rule.matchPackageNames).toEqual(['@seasonal/kit', 'weudlll-cyber/seasonal-kit']);
    // `null` ends a group an earlier rule set; an absent key would leave it in.
    expect(rule.groupName).toBeNull();
    expect(rule.automerge).toBe(false);
  });

  it('says that it goes after the group rule', () => {
    expect(doc).toContain('**after** the group rule');
  });
});
