/**
 * @file   tests/workflows.test.ts
 * @brief  The GitHub workflows keep the rules the audits set: least privilege, a time limit on
 *         every job, every action pinned to a full commit SHA, and no untrusted input in a
 *         `run` line.
 *
 * Responsibility: reads the workflow files and the local actions' action.yml under .github as text:
 *                 - a top-level `permissions:` block, and no job asking for `write` beyond
 *                   `security-events` (CodeQL's results), except the release image's two
 *                   workflows, which write packages and take the signing identity (K109), and
 *                   the branch sweep, whose one job writes contents to delete branches (K372);
 *                 - the release image is signed without a key, only on a tag (K109);
 *                 - `timeout-minutes` on every job that runs steps, so a hung step cannot hold a
 *                   runner for the default six hours;
 *                 - the reusable scan (./scan.yml) blocks nothing unless its caller says so
 *                   (K108), and then fails only on a high or critical finding or a scan that
 *                   did not run, never on ZAP's warnings (K113): its judging steps are run on a
 *                   fixture for each case;
 *                 - every `uses:` is a local action or `owner/name@<40 hex>`;
 *                 - no image comes from Docker Hub (K191): the Dockerfile, the database tests
 *                   and the workflows name `mirror.gcr.io` or `ghcr.io` only;
 *                 - no `${{ … }}` expression of the event, a branch name, or a title inside a
 *                   `run:` block (an injection route); `concurrency` may use them.
 *                 The job and check names are not touched here (branch protection, K13).
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (night audit 2026-11-25, piece 4e).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const root = new URL('../.github/', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8');
const workflows = readdirSync(new URL('workflows/', root)).filter((f) => f.endsWith('.yml'));
const actions = readdirSync(new URL('actions/', root)).map((d) => `actions/${d}/action.yml`);

// The release image's workflow and its proof push and sign, and delete the test image (K109).
const RELEASES = ['release-image.yml', 'release-image-test.yml', 'release-image-dry-test.yml'];
const RELEASE_WRITES = ['packages', 'id-token'];
// The branch sweep deletes branches, so its one job writes repository contents (K372).
const SWEEPS = ['sweep-branches.yml'];

// The text of each job under `jobs:`, by name.
function jobsOf(text: string): [string, string][] {
  const after = text.split(/^jobs:\s*$/m)[1] ?? '';
  const parts = after.split(/^ {2}([a-z][\w-]*):\s*$/m);
  const out: [string, string][] = [];
  for (let i = 1; i < parts.length; i += 2) out.push([parts[i] ?? '', parts[i + 1] ?? '']);
  return out;
}

describe.each(workflows)('workflow %s', (file) => {
  const text = read(`workflows/${file}`);

  it('has top-level permissions, and no write beyond the analysis results', () => {
    expect(text).toMatch(/^permissions:\s*\n\s+contents: read/m);
    const writes = [...text.matchAll(/^\s+([\w-]+): write/gm)].map((m) => m[1]);
    const allowed = [
      'security-events',
      ...(RELEASES.includes(file) ? RELEASE_WRITES : []),
      ...(SWEEPS.includes(file) ? ['contents'] : []),
    ];
    expect(writes.filter((w) => !allowed.includes(w ?? ''))).toEqual([]);
  });

  it('gives every job a time limit', () => {
    const jobs = jobsOf(text);
    expect(jobs.length).toBeGreaterThan(0);
    // A job that calls a reusable workflow cannot name one: the called jobs carry theirs.
    for (const [name, body] of jobs.filter(([, b]) => !/^ {4}uses: /m.test(b)))
      expect(body, `job ${name}`).toMatch(/^\s+timeout-minutes: \d+/m);
  });
});

describe('every action', () => {
  it.each([...workflows.map((f) => `workflows/${f}`), ...actions])(
    '%s uses only local actions or full commit SHAs',
    (file) => {
      const uses = [...read(file).matchAll(/^\s*-?\s*uses:\s*(\S+)/gm)].map((m) => m[1] ?? '');
      for (const u of uses)
        expect(u.startsWith('./') || /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(u), u).toBe(true);
    },
  );

  it.each([...workflows.map((f) => `workflows/${f}`), ...actions])(
    '%s has no event or branch expression inside a run block',
    (file) => {
      const lines = read(file).split('\n');
      let inRun = false;
      let indent = 0;
      const bad: string[] = [];
      for (const line of lines) {
        const run = /^(\s*)(?:-\s+)?run:\s*(.*)$/.exec(line);
        if (run) {
          inRun = true;
          indent = (run[1] ?? '').length;
          if (/\$\{\{/.test(run[2] ?? '')) bad.push(line.trim());
        } else if (inRun && line.trim() !== '' && line.length - line.trimStart().length <= indent) {
          inRun = false;
        } else if (inRun && /\$\{\{/.test(line)) bad.push(line.trim());
      }
      expect(bad).toEqual([]);
    },
  );
});

describe('no image comes from Docker Hub, which limits a shared runner’s pulls (K191)', () => {
  const at = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  // A reference to an image: a workflow's variables, a Dockerfile's base, a test's database.
  const NAMED =
    /(?:_IMAGE: |UNSIGNED_REFERENCE: |^FROM |PG_IMAGE:-|')([\w./-]+(?::[\w.-]+)?@sha256:[0-9a-f]{64})/gm;

  it.each([
    ...workflows.map((file) => `.github/workflows/${file}`),
    '.github/test-image/Dockerfile',
    'tests/db-roles.integration.test.ts',
    'ops/test/backup.test.sh',
  ])('%s names every image with a registry of its own', (file) => {
    for (const [, image] of at(file).matchAll(NAMED))
      expect(image).toMatch(/^(mirror\.gcr\.io|ghcr\.io)\//);
  });

  it('gives the images the build actions and a project’s files pull the mirror too', () => {
    const release = read('workflows/release-image.yml');
    // Both are named once, with tag and digest, where Renovate's `*_IMAGE` manager reads them.
    expect(release).toMatch(
      /BINFMT_IMAGE: mirror\.gcr\.io\/tonistiigi\/binfmt:[\w.-]+@sha256:[0-9a-f]{64}/,
    );
    expect(release).toMatch(
      /BUILDKIT_IMAGE: mirror\.gcr\.io\/moby\/buildkit:v[\d.]+@sha256:[0-9a-f]{64}/,
    );
    expect(release).toContain('image: ${{ env.BINFMT_IMAGE }}');
    expect(release).toContain('driver-opts: image=${{ env.BUILDKIT_IMAGE }}');
    expect(release).toContain('mirrors = ["mirror.gcr.io"]');
    expect(read('workflows/scan.yml')).toContain('"registry-mirrors" = ["https://mirror.gcr.io"]');
  });
});

describe('the reusable scan (K108)', () => {
  const scan = read('workflows/scan.yml');

  it('is called by other projects, and by default only reports', () => {
    expect(scan).toMatch(/^on:\s*\n {2}workflow_call:/m);
    expect(scan).toMatch(/^ {6}blocking:\n(?: {8}.*\n)*? {8}default: false/m);
    expect(scan).toContain('if [ "$BLOCKING" = true ]; then exit 1; fi');
    // Only the verdict may fail the run: every scan notes its result instead.
    expect(scan.match(/\bexit 1\b/g)).toHaveLength(1);
  });
});

// A step's `run:` script from the reusable scan, by the step's name.
function stepScript(name: string): string {
  const scan = read('workflows/scan.yml');
  const at = scan.indexOf(`- name: ${name}\n`);
  const body = /^ {8}run: \|\n((?: {10}.*\n|\n)+)/m.exec(scan.slice(at));
  if (at < 0 || body === null) throw new Error(`no step ${name} in scan.yml`);
  return body[1]?.replace(/^ {10}/gm, '') ?? '';
}

// Runs the two judging steps on a report folder: ZAP's exit code and alerts, and the lines the
// other scans noted; returns the results and whether the verdict failed.
function judged(options: {
  zapExit: number;
  alerts?: readonly string[];
  noted?: readonly string[];
  blocking: boolean;
}) {
  const report = mkdtempSync(join(tmpdir(), 'sk-scan-'));
  try {
    mkdirSync(join(report, 'zap'));
    writeFileSync(join(report, 'zap-exit'), `${String(options.zapExit)}\n`);
    if (options.alerts !== undefined) {
      const alerts = options.alerts.map((code) => ({ riskcode: code }));
      writeFileSync(join(report, 'zap', 'zap.json'), JSON.stringify({ site: [{ alerts }] }));
    }
    writeFileSync(join(report, 'results'), (options.noted ?? ['image ok']).join('\n') + '\n');
    const env = { ...process.env, REPORT: report, BLOCKING: String(options.blocking) };
    // One shell for both steps: the second reads what the first noted, as the job's steps do.
    const script = `${stepScript('ZAP result')}
(
${stepScript('Verdict')}
)`;
    const verdict = spawnSync('bash', ['-c', script], { env, encoding: 'utf8' });
    const results = readFileSync(join(report, 'results'), 'utf8').trim().split('\n');
    return { results, failed: verdict.status !== 0, said: verdict.stdout };
  } finally {
    rmSync(report, { recursive: true, force: true });
  }
}

// Each judgement starts a shell, which is slow on Windows when the machine is busy.
describe('what the blocking scan fails on (K113, v0.47.0)', { timeout: 60_000 }, () => {
  it('does not fail on ZAP’s warnings, with or without blocking, and says so', () => {
    for (const exit of [1, 2]) {
      const run = judged({ zapExit: exit, alerts: ['2', '1', '0'], blocking: true });
      expect(run.results).toContain('zap warnings');
      expect(run.failed).toBe(false);
      expect(run.said).toContain('zap warnings, not blocking');
    }
  });

  it('fails on a high-risk ZAP alert only where blocking is asked for', () => {
    const run = judged({ zapExit: 2, alerts: ['1', '3'], blocking: true });
    expect(run.results).toContain('zap findings');
    expect(run.failed).toBe(true);
    expect(judged({ zapExit: 2, alerts: ['3'], blocking: false }).failed).toBe(false);
  });

  it('fails on a finding of Trivy only where blocking is asked for, a clean ZAP run alongside', () => {
    const noted = ['image ok', 'trivy-image findings'];
    expect(judged({ zapExit: 0, noted, blocking: true }).failed).toBe(true);
    expect(judged({ zapExit: 0, noted, blocking: false }).failed).toBe(false);
    expect(judged({ zapExit: 0, blocking: true }).results).toContain('zap clean');
  });

  it('counts a ZAP run that did not run, or left no report, as a scan that failed', () => {
    expect(judged({ zapExit: 3, blocking: true })).toMatchObject({ failed: true });
    expect(judged({ zapExit: 3, blocking: true }).results).toContain('zap failed');
    // Exit 2 without its alerts' report is not "only warnings".
    expect(judged({ zapExit: 2, blocking: true }).results).toContain('zap failed');
    expect(judged({ zapExit: 2, blocking: false }).failed).toBe(false);
  });

  it('passes a run in which every scan is clean or ok', () => {
    const run = judged({ zapExit: 0, noted: ['image ok', 'trivy-image clean'], blocking: true });
    expect(run.failed).toBe(false);
    expect(run.said).toBe('');
  });
});

describe('the release image (K109)', () => {
  const release = read('workflows/release-image.yml');

  it('is built on a tag only, and signs the image and its SBOM without a key', () => {
    expect(release).toContain('if [ "$GITHUB_REF_TYPE" != tag ]');
    expect(release).toContain('cosign sign --yes "$IMAGE@$DIGEST"');
    expect(release).toContain('cosign attest --yes --type cyclonedx');
    // Keyless: no key file, no secret of its own.
    expect(release).not.toMatch(/--key\b|\bsecrets\.|COSIGN_(PASSWORD|PRIVATE)/);
    expect(release).toMatch(/^ {6}id-token: write/m);
  });

  it('takes a dry run that needs no tag and pushes, logs in and signs nothing (v0.48.0)', () => {
    expect(release).toMatch(/^ {6}dry_run:\n(?: {8}.+\n)*? {8}default: false\n {8}type: boolean/m);
    // Each step that touches the registry or the signing identity is off in a dry run.
    for (const step of [
      'Only a tag releases',
      'uses: docker/login-action',
      'uses: sigstore/cosign-installer',
      'Sign the image and its SBOM',
      'How to verify',
    ]) {
      const at = release.indexOf(step);
      expect(at, step).toBeGreaterThan(0);
      // The `if:` sits in the step's first lines, before its `run` or `with`.
      expect(release.slice(Math.max(0, at - 90), at + 120), step).toContain('!inputs.dry_run');
    }
    expect(release).toContain('push: ${{ !inputs.dry_run }}');
    expect(release).toContain('load: ${{ inputs.dry_run }}');
  });

  it('proves its dry run on a pull request: no reference, no package, no tag', () => {
    const dry = read('workflows/release-image-dry-test.yml');
    expect(dry).toContain('dry_run: true');
    expect(dry).toMatch(/^on:\n {2}pull_request:/m);
    expect(dry).toContain("'HTTP 404'");
    expect(dry).toContain('seasonal-kit-dry-image');
    expect(dry).not.toMatch(/contents: write/);
  });

  it('is proven on a throw-away tag that removes its image whatever happens', () => {
    const proof = read('workflows/release-image-test.yml');
    expect(proof).toContain("tags: ['sk-test-image-*']");
    expect(proof).toMatch(/if: always\(\)[\s\S]*gh api -X DELETE "\$PACKAGE"/);
  });
});
