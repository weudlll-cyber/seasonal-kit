/**
 * @file   tests/play-workflow.test.ts
 * @brief  The reusable played-match workflow (.github/workflows/play.yml, v0.61.0, K172) keeps
 *         what the owner decided: report only, the nightly set, pictures of the last run only.
 *
 * Responsibility: reads the workflow as text: it is called, never triggered by a push or a pull
 *                 request; it asks for the nightly windows and hands each job its part, and the
 *                 parts it names by default are 1/n to n/n; a run without a result fails and says which
 *                 of three it was (K317, the decision step is run here, by bash, on every case), a
 *                 finding inside a match that ran only warns; the summary reaches the run page; the
 *                 artifacts are kept one day.
 *                 That every action is pinned and every job has a time limit is
 *                 tests/workflows.test.ts, for every workflow.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const play = readFileSync(
  new URL('../.github/workflows/play.yml', import.meta.url),
  'utf8',
).replaceAll('\r\n', '\n');

// A step of the workflow by its name: its lines up to the next step.
const stepOf = (name: string): string =>
  play.split(/\n(?= {6}- )/).find((s) => s.includes(`name: ${name}\n`)) ?? '';

// The shell of a step, as the runner would run it.
const scriptOf = (name: string): string =>
  stepOf(name)
    .split('run: |\n')[1]
    ?.replaceAll(/^ {10}/gm, '') ?? '';

describe('the step that decides whether the match gave a result (K317)', () => {
  let temp = '';
  beforeEach(() => {
    temp = mkdtempSync(join(tmpdir(), 'sk-play-decision-'));
    mkdirSync(join(temp, 'sk-play'));
  });
  afterEach(() => {
    rmSync(temp, { recursive: true, force: true });
  });

  // What the step does with the play command's code and the files the match wrote.
  const decide = (code: number, files: readonly string[]) => {
    for (const file of files) writeFileSync(join(temp, 'sk-play', file), 'text\n');
    const run = spawnSync('bash', ['-c', scriptOf('The match gave a result')], {
      env: { ...process.env, CODE: String(code), RUNNER_TEMP: temp.replaceAll('\\', '/') },
      encoding: 'utf8',
    });
    return { status: run.status, said: run.stdout };
  };

  it('passes a match that ran to its end clean', () => {
    expect(decide(0, ['summary.md', 'compare.md'])).toEqual({ status: 0, said: '' });
  });

  it('fails the play command that failed before the match was over, and says so', () => {
    const { status, said } = decide(1, []);
    expect(status).toBe(1);
    expect(said).toContain('::error title=The play command failed::');
    // A report written before the failure is no match that ran to its end.
    expect(decide(2, ['summary.md']).said).toContain('The play command failed');
  });

  it('fails a match that wrote no report, whatever the code, and says so', () => {
    for (const code of [0, 1]) {
      const { status, said } = decide(code, code === 0 ? [] : ['compare.md']);
      expect(status).toBe(1);
      expect(said).toContain('::error title=The match wrote no report::');
    }
  });

  it('only warns for a finding inside a match that ran to its end', () => {
    const { status, said } = decide(1, ['summary.md', 'compare.md']);
    expect(status).toBe(0);
    expect(said).toContain('::warning title=The match found something new::');
    expect(said).not.toContain('::error');
  });

  it('runs where the match ran, not where it was cancelled or never started', () => {
    expect(stepOf('The match gave a result')).toContain(
      "if: ${{ !cancelled() && steps.match.outcome == 'success' }}",
    );
    expect(stepOf('The match gave a result')).toContain('CODE: ${{ steps.match.outputs.code }}');
  });
});

describe('the played match workflow', () => {
  it('is only called, by a game’s own schedule', () => {
    expect(play).toMatch(/^on:\n {2}workflow_call:/m);
    expect(play).not.toMatch(/^ {2}(push|pull_request|schedule):/m);
  });

  it('plays the nightly windows, in parts that are together the whole set', () => {
    expect(play).toContain('SK_PLAY_SET: night');
    expect(play).toContain('SK_PLAY_PART: ${{ matrix.part }}');
    const parts = JSON.parse(/default: '(\[.*\])'/.exec(play)?.[1] ?? '[]') as string[];
    expect(parts).toEqual(parts.map((_, i) => `${String(i + 1)}/${String(parts.length)}`));
    expect(parts.length).toBeGreaterThan(0);
  });

  it('hides nothing: neither command is followed by a warning that lets a failure through (K317)', () => {
    expect(play).not.toMatch(/\|\| echo/);
    // The start command is a step of its own, so a failure fails it and names it.
    expect(play).toMatch(
      /- name: The start command\n {8}if: inputs\.start != ''\n {8}run: bash -c "\$START"\n/,
    );
    // The play command's code is kept for the step that decides, not swallowed.
    expect(play).toContain('bash -c "$PLAY" || code=$?');
    expect(play).toContain('echo "code=$code" >>"$GITHUB_OUTPUT"');
  });

  it('keeps the summary and the pictures of a run that failed, not of one that was cancelled', () => {
    for (const name of ['Summary', 'The name of the pictures']) {
      expect(stepOf(name)).toContain('if: ${{ !cancelled() }}');
    }
    expect(play).toMatch(/upload-artifact@\w+ # v[\d.]+\n {8}if: \$\{\{ !cancelled\(\) \}\}/);
    expect(play).toContain('$GITHUB_STEP_SUMMARY');
  });

  it('uses no action of the kit’s own: a game’s checkout has only the setup it copied', () => {
    const local = [...play.matchAll(/uses: (\.\/\S+)/g)].map((m) => m[1]);
    expect(local).toEqual(['./.github/actions/setup']);
  });

  it('takes the caller’s variables, never one the match is run by (v0.64.6)', () => {
    expect(play).toContain('SETTINGS: ${{ inputs.env }}');
    expect(play).toContain(`>>"$GITHUB_ENV"`);
    expect(play).toContain('^(SK_PLAY_|GITHUB_|RUNNER_|PLAY=|START=)');
  });

  it('keeps the pictures of the last run only', () => {
    expect(play.match(/retention-days: (\d+)/g)).toEqual(['retention-days: 1']);
  });

  it('names the pictures by the call and the attempt, so two runs never share a name (K316)', () => {
    const name = /name: (play-pictures-[^\n]+)/.exec(play)?.[1] ?? '';
    expect(name).toBe('play-pictures-${{ steps.who.outputs.id }}-${{ strategy.job-index }}');
    // The id comes from what makes a call its own: both commands, the variables and the attempt.
    const who = /- id: who\n(.*?)\n {6}- uses: actions\/upload-artifact/s.exec(play)?.[1] ?? '';
    for (const part of ['"$START"', '"$PLAY"', '"$ENV_LINES"', '"$ATTEMPT"']) {
      expect(who).toContain(part);
    }
    expect(who).toContain('ATTEMPT: ${{ github.run_attempt }}');
  });
});
