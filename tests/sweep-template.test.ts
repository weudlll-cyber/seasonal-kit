/**
 * @file   tests/sweep-template.test.ts
 * @brief  The sweep's workflow template keeps its rules, and each game has a preview port of its
 *         own (K130).
 *
 * Responsibility: docs/templates/sweep.yml starts only by hand (with a branch) or on its nightly
 *                 schedule, never on a push or a pull request, reads only, pins every action by
 *                 commit, keeps no cache and keeps its report; Renovate updates its pins; ADOPTION
 *                 gives each game's `sk-preview` command its own port.
 * Source:         new in the kit (v0.43.0).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const template = read('docs/templates/sweep.yml').replaceAll('\r\n', '\n');
// The `on:` block: its lines up to the next key at the left edge.
const triggers = /\non:\n((?: .*\n|\n)+)/.exec(template)?.[1] ?? '';

describe('the sweep’s workflow template', () => {
  it('starts by hand on a branch and nightly, never for a push or a pull request', () => {
    const named = [...triggers.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]);
    expect(named).toEqual(['workflow_dispatch', 'schedule']);
    expect(triggers).toMatch(/inputs:\n\s+branch:/);
    expect(triggers).toMatch(/- cron: '\d+ \d+ \* \* \*'/);
    // Without a branch named, the one the run was started on, never another.
    expect(template).toContain('ref: ${{ inputs.branch || github.ref }}');
    expect(triggers).toContain("default: ''");
  });

  it('takes the checks as an input and hands them to the sweep through env, only checked names', () => {
    expect(triggers).toMatch(/inputs:\n(?:.*\n)*\s+checks:/);
    // Through env, never expanded into the command line; the nightly run has no input at all.
    expect(template).toContain('SK_SWEEP_CHECKS: ${{ inputs.checks }}');
    expect(template).not.toMatch(/run:.*\$\{\{ *inputs\./);
    expect(template).toContain('(probe|floors|axe|contrast)');
    expect(triggers).not.toMatch(/schedule:\n(?:.*\n)*\s+inputs:/);
  });

  it('reads only, pins every action by commit, and keeps the report', () => {
    expect(template).toContain('permissions:\n  contents: read\n');
    expect(template).toContain('persist-credentials: false');
    const used = [...template.matchAll(/uses: (\S+)/g)].map((m) => m[1] ?? '');
    expect(used.length).toBeGreaterThanOrEqual(4);
    for (const action of used) expect(action).toMatch(/@[a-f0-9]{40}$/);
    expect(used.some((action) => action.startsWith('actions/upload-artifact@'))).toBe(true);
    expect(template).toContain('--reporter=list,blob');
    expect(template).toContain('merge-reports --reporter=list,html');
    expect(template).toContain('name: sweep-report');
    // Nothing a branch's run leaves behind reaches master's runs.
    expect(template).toContain('package-manager-cache: false');
    expect(template).not.toMatch(/^\s+cache:/m);
  });

  it('has its pins updated by Renovate', () => {
    const config = JSON.parse(read('renovate.json')) as {
      'github-actions': { managerFilePatterns: string[] };
    };
    const patterns = config['github-actions'].managerFilePatterns.map(
      (p) => new RegExp(p.slice(1, -1)),
    );
    expect(patterns.some((p) => p.test('docs/templates/sweep.yml'))).toBe(true);
  });
});

describe('the sweep’s workflow template in parts', () => {
  it('runs the sweep in parts side by side, merges them, and is red where a part is (v0.54.0)', () => {
    const shards = [
      ...(/shard: \[([^\]]*)\]/.exec(template)?.[1] ?? '').matchAll(/'(\d+)\/(\d+)'/g),
    ];
    // Three parts, `i/n` with one n and every i once, the kit's advice.
    expect(shards.map((m) => m[1])).toEqual(['1', '2', '3']);
    expect(new Set(shards.map((m) => m[2]))).toEqual(new Set(['3']));
    // A part that finds something does not stop the others, and each hands its part on by env.
    expect(template).toContain('fail-fast: false');
    expect(template).toContain('SK_SWEEP_SHARD: ${{ matrix.shard }}');
    expect(template).not.toMatch(/run:.*\$\{\{ *matrix\./);
    // One artifact per part, merged by one summary that runs after all of them, also if some failed.
    expect(template).toContain('name: sweep-blob-${{ strategy.job-index }}');
    expect(template).toMatch(/summary:\n {4}needs: sweep\n {4}if: \$\{\{ !cancelled\(\) \}\}/);
    expect(template).toContain('pattern: sweep-blob-*');
    expect(template).toContain('merge-multiple: true');
    // Every part's blob has a name of its own, or the merged folder keeps one zip (SC-N35).
    expect(template).toContain('PLAYWRIGHT_BLOB_OUTPUT_NAME: report-${{ strategy.job-index }}.zip');
    // A part that left no blob must still turn the summary red.
    expect(template).toMatch(
      /if: \$\{\{ needs\.sweep\.result != 'success' \}\}\n {8}run: \|\n(?: {10}.*\n)*? {10}exit 1/,
    );
  });

  it('splits the parts by the seconds the last run measured, and hands on what this one measures (v0.69.0)', () => {
    for (const text of [template, read('.github/workflows/sweep.yml').replaceAll('\r\n', '\n')]) {
      // Each part reads the committed balance and writes its own file of seconds.
      expect(text).toMatch(/SK_SWEEP_BALANCE: .*sweep-times\.json/);
      expect(text).toContain('SK_SWEEP_TIMES: times/part-${{ strategy.job-index }}.json');
      // The parts' files go up as one artifact each and are merged into one the game commits.
      expect(text).toContain('name: sweep-times-${{ strategy.job-index }}');
      expect(text).toContain('pattern: sweep-times-*');
      expect(text).toMatch(/name: sweep-times\n {10}path: sweep-times\.json/);
    }
  });
});

describe('the kit’s own sweep in parts (v0.56.0)', () => {
  const own = read('.github/workflows/sweep.yml').replaceAll('\r\n', '\n');
  const spec = read('showcase/sweep-parts.spec.ts');

  it('is the template with the kit’s values, and checks that every screen was walked once', () => {
    expect(own).toContain('PLAYWRIGHT_BLOB_OUTPUT_NAME: report-${{ strategy.job-index }}.zip');
    expect(own).toContain("shard: ['1/3', '2/3', '3/3']");
    expect(own).toContain('merge-multiple: true');
    const listed = /const PARTED_SCREENS = \[([^\]]*)\]/.exec(spec)?.[1] ?? '';
    const screens = [...listed.matchAll(/'([^']+)'/g)].map((m) => m[1] ?? '');
    expect(screens.length).toBeGreaterThan(3);
    // The summary's list is the spec's, in the order `sort` gives it.
    expect(own).toContain(`EXPECTED: '${[...screens].sort().join(' ')}'`);
  });
});

describe('the games’ preview ports', () => {
  const plan = read('docs/ADOPTION.md');
  const ports = [...plan.matchAll(/sk-preview --slug (\S+)[^`]*?--port (\d+)/g)].map(
    (m) => `${m[1] ?? ''} ${m[2] ?? ''}`,
  );

  it('give each game one of its own', () => {
    expect(ports.sort()).toEqual(['bingo 4490', 'cases 4420', 'mini-games 4410', 'party 4430']);
  });

  it('are the ports of the addresses beside them', () => {
    expect(plan).not.toContain('127.0.0.1:4400');
  });
});
