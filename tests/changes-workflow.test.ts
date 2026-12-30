/**
 * @file   tests/changes-workflow.test.ts
 * @brief  The check tiers' change detection (.github/workflows/changes.yml, v0.56.0) decides as
 *         the HANDBOOK says, and fails closed.
 *
 * Responsibility: runs the workflow's two steps in bash: "What the change touches" on lists of
 *                 paths (docs only: Markdown at the root, docs/**, reports/**, .github/**\/*.md and
 *                 nothing `not-docs` names; the image: a Dockerfile, a compose file, a lockfile;
 *                 no paths: every job and the image), and "The change's paths" in a throw-away git
 *                 repository (a pull request's merge commit against its first parent; no base, a
 *                 zero base or a base given by hand that is empty write no paths). The kit's
 *                 ci.yml calls it, and its `not-docs` names every docs file a test reads, so a
 *                 change to one never skips the tests.
 * Depends on:     vitest, node:child_process (bash, git)
 * Source:         new in the kit.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { readText as read } from './workflowText.js';

const workflow = read('.github/workflows/changes.yml');
const ci = read('.github/workflows/ci.yml');

// A step's `run:` script, by the step's name.
function stepScript(name: string): string {
  const at = workflow.indexOf(`- name: ${name}\n`);
  const body = /^ {8}run: \|\n((?: {10}.*\n|\n)+)/m.exec(workflow.slice(at));
  if (at < 0 || body === null) throw new Error(`no step ${name} in changes.yml`);
  return body[1]?.replace(/^ {10}/gm, '') ?? '';
}

// An input's default, unquoted.
function input(name: string): string {
  const found = new RegExp(`\\n {6}${name}:\\n(?: {8}.*\\n)*? {8}default: '(.*)'\\n`).exec(
    workflow,
  );
  if (found === null) throw new Error(`no input ${name}`);
  return found[1] ?? '';
}

const KIT_NOT_DOCS = /\n {6}not-docs: '(.*)'\n/.exec(ci)?.[1] ?? '';

// The outputs a step wrote, the last value of each name winning (as GitHub reads them).
function outputs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const many = /^(\w+)<<(\w+)$/.exec(line);
    if (many === null) {
      const one = /^(\w+)=(.*)$/.exec(line);
      if (one !== null) out[one[1] ?? ''] = one[2] ?? '';
      continue;
    }
    const end = lines.indexOf(many[2] ?? '', i + 1);
    out[many[1] ?? ''] = lines.slice(i + 1, end).join('\n');
    i = end;
  }
  return out;
}

// Runs a step in bash with its env; returns what it wrote to GITHUB_OUTPUT and RUNNER_TEMP.
function run(step: string, env: Record<string, string>, cwd?: string) {
  const temp = mkdtempSync(join(tmpdir(), 'sk-changes-'));
  try {
    const output = join(temp, 'output');
    writeFileSync(output, '');
    for (const [file, text] of Object.entries(env).filter(([k]) => k.startsWith('FILE_'))) {
      writeFileSync(join(temp, file.slice(5).toLowerCase()), text);
    }
    const said = spawnSync('bash', ['-c', stepScript(step)], {
      cwd,
      env: { ...process.env, ...env, RUNNER_TEMP: temp, GITHUB_OUTPUT: output },
      encoding: 'utf8',
    });
    expect(said.status, said.stderr).toBe(0);
    const files = readdirSync(temp);
    return {
      out: outputs(readFileSync(output, 'utf8')),
      changed: files.includes('changed') ? readFileSync(join(temp, 'changed'), 'utf8') : undefined,
    };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

// The decision on a list of changed paths, with the workflow's defaults or the kit's not-docs.
function decide(paths: readonly string[], notDocs = '') {
  const lines = paths.map((p) => `${p}\n`).join('');
  return run('What the change touches', {
    DOCS: input('docs'),
    NOT_DOCS: notDocs,
    IMAGE: input('image'),
    ...(paths.length > 0 ? { FILE_CHANGED: lines, FILE_KEPT: lines } : {}),
  }).out;
}

// Each judgement starts a shell, which is slow on Windows when the machine is busy.
describe('what a change touches (v0.56.0)', { timeout: 60_000 }, () => {
  it('is docs only when every path is root Markdown, docs/**, reports/** or .github/**/*.md', () => {
    const paths = ['README.md', 'docs/HANDBOOK.md', 'reports/2026-12-07.md', '.github/PR.md'];
    expect(decide(paths)).toEqual({ docs_only: 'true', image: 'false', files: paths.join('\n') });
  });

  it('is not docs only for any other path, Markdown the app reads included', () => {
    for (const other of ['src/a.ts', 'server/src/info/seed/a.md', '.github/workflows/ci.yml']) {
      expect(decide(['README.md', other]).docs_only, other).toBe('false');
    }
  });

  it('counts what not-docs names as code: the kit’s templates and the docs its tests read', () => {
    const read = ['docs/templates/sweep.yml', 'docs/ADOPTION.md', 'docs/OPERATIONS.md'];
    for (const path of [...read, 'docs/HANDBOOK.md']) {
      expect(decide([path], KIT_NOT_DOCS).docs_only, path).toBe('false');
    }
    expect(decide(['docs/DECISIONS.md'], KIT_NOT_DOCS).docs_only).toBe('true');
  });

  it('changes the image only with a Dockerfile, a compose file or a lockfile', () => {
    for (const path of [
      'Dockerfile',
      'deploy/site/Dockerfile',
      'app.dockerfile',
      'compose.yaml',
      'deploy/docker-compose.prod.yml',
      'pnpm-lock.yaml',
      'package-lock.json',
    ]) {
      expect(decide(['src/a.ts', path]).image, path).toBe('true');
    }
    // Anything named Dockerfile.* counts (more checks, never fewer); other files do not.
    expect(decide(['src/a.ts', 'package.json', 'docs/docker.md']).image).toBe('false');
  });

  it('fails closed without paths: every job, and the image', () => {
    expect(decide([])).toEqual({ docs_only: 'false', image: 'true' });
  });
});

describe('the change’s paths (v0.56.0)', { timeout: 60_000 }, () => {
  const git = (cwd: string, ...args: string[]) => {
    const done = spawnSync('git', args, { cwd, encoding: 'utf8' });
    expect(done.status, done.stderr).toBe(0);
  };

  it('are a pull request’s merge commit against its first parent; no base gives none', () => {
    const repo = mkdtempSync(join(tmpdir(), 'sk-changes-repo-'));
    try {
      git(repo, 'init', '-q');
      for (const [file, text] of [
        ['a.ts', '1'],
        ['README.md', '2'],
      ] as const) {
        writeFileSync(join(repo, file), text);
        git(repo, 'add', file);
        git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.org', 'commit', '-qm', file);
      }
      const step = "The change's paths";
      expect(run(step, { EVENT: 'pull_request' }, repo).changed).toBe('README.md\n');
      expect(run(step, { EVENT: 'push', BEFORE: '0'.repeat(40) }, repo).changed).toBeUndefined();
      expect(run(step, { EVENT: 'push', BEFORE: '' }, repo).changed).toBeUndefined();
      expect(run(step, { EVENT: 'schedule', BASE_INPUT: '' }, repo).changed).toBeUndefined();
    } finally {
      rmSync(repo, { recursive: true, force: true });
    }
  });
});

describe('the kit’s own ci.yml', () => {
  it('calls the detection, and its not-docs names every docs file a test reads', () => {
    expect(ci).toContain('uses: ./.github/workflows/changes.yml');
    const notDocs = new RegExp(KIT_NOT_DOCS);
    const docs = new RegExp(input('docs'));
    // Every docs path in a string of a test (this file's own fixtures left out).
    const sources = readdirSync(new URL('../tests/', import.meta.url))
      .filter((f) => f !== 'changes-workflow.test.ts')
      .map((f) => read(`tests/${f}`));
    const named = [...sources, read('src/testing/privacyData.test.ts')].flatMap((text) =>
      [...text.matchAll(/['`](?:\.\.\/)*(docs\/[\w./-]+\.\w+)['`]/g)].map((m) => m[1] ?? ''),
    );
    expect(named).toContain('docs/ADOPTION.md');
    for (const path of named) if (docs.test(path)) expect(notDocs.test(path), path).toBe(true);
  });

  it('skips the full jobs on a docs-only change, and builds the image only when it changed', () => {
    for (const job of ['verify', 'osv-scanner', 'ops', 'showcase-shard']) {
      expect(ci, job).toMatch(
        new RegExp(
          `\\n  ${job}:\\n(?: {4}name: .*\\n)?    needs: changes\\n(?: {4}#.*\\n)*    if: \\$\\{\\{ !cancelled\\(\\) && needs\\.changes\\.outputs\\.docs_only != 'true' \\}\\}`,
        ),
      );
    }
    expect(ci).toMatch(/\n {2}gitleaks:\n {4}runs-on/);
    expect(ci).toContain("if: ${{ !cancelled() && needs.changes.outputs.image != 'false' }}");
  });

  it('keeps the required check `showcase` as the one job that sums the three shards up (K306)', () => {
    const sum = /\n {2}showcase:\n([\s\S]*?)(?=\n {2}\w[\w-]*:\n|$)/.exec(ci)?.[1] ?? '';
    expect(sum).toContain('needs: [changes, showcase-shard]');
    // always(): a failed or cancelled shard turns the check red; a docs-only change still skips it.
    expect(sum).toContain("if: ${{ always() && needs.changes.outputs.docs_only != 'true' }}");
    expect(sum).toContain('run: test "$SHARDS" = success');
    expect(ci).toContain('shard: [1, 2, 3]');
    expect(ci).toContain('run: pnpm showcase:shard "$SHARD/3"');
  });

  it('builds the image when the scan workflow or the test image changes too (01-16)', () => {
    const image = new RegExp(/\n {6}image: '(.*)'\n/.exec(ci)?.[1] ?? '(none)');
    for (const path of [
      '.github/workflows/scan.yml',
      '.github/test-image/Dockerfile',
      '.github/test-image/app/index.html',
      'pnpm-lock.yaml',
    ]) {
      expect(image.test(path), path).toBe(true);
    }
    for (const path of ['src/a.ts', '.github/workflows/ci.yml', 'docs/HANDBOOK.md']) {
      expect(image.test(path), path).toBe(false);
    }
  });
});
