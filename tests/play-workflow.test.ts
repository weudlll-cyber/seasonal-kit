/**
 * @file   tests/play-workflow.test.ts
 * @brief  The reusable played-match workflow (.github/workflows/play.yml, v0.61.0, K172) keeps
 *         what the owner decided: report only, the nightly set, pictures of the last run only.
 *
 * Responsibility: reads the workflow as text: it is called, never triggered by a push or a pull
 *                 request; it asks for the nightly windows and hands each job its part, and the
 *                 parts it names by default are 1/n to n/n; a match that fails warns and does not
 *                 fail the job; the summary reaches the run page; the artifacts are kept one day.
 *                 That every action is pinned and every job has a time limit is
 *                 tests/workflows.test.ts, for every workflow.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const play = readFileSync(
  new URL('../.github/workflows/play.yml', import.meta.url),
  'utf8',
).replaceAll('\r\n', '\n');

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

  it('reports only: a match that fails warns, and the run page has the summary', () => {
    expect(play).not.toMatch(/\bexit [1-9]/);
    expect(play).toMatch(/bash -c "\$PLAY" \|\| echo '::warning::/);
    expect(play).toContain('summary.md" >>"$GITHUB_STEP_SUMMARY"');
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
