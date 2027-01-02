/**
 * @file   src/testing/reviewCheck.ts
 * @brief  The verdicts of a picture review: set, carried over, and checked (picture review, K379).
 *
 * Responsibility: `setVerdict(dir, id, verdict, why)` writes one group's verdict and its one line why into
 *                 `review.json` (and `review.md`); a short word (`kit`, `wanted`, `fault`) is accepted for the
 *                 three verdicts. `carryVerdicts(from, dir)` copies the verdicts of an earlier review into a new
 *                 run for every group whose id and `signature` are the same (its pictures did not change), so
 *                 after a fix only the groups that changed are looked at again. `checkReview(dir)` returns the
 *                 problems that stop a report from saying "pictures reviewed": a group without a verdict or
 *                 without a why, a verdict that is not one of the three, a verdict "fault" (the author fixes it
 *                 and runs again), a group count that is not the run's (`verdict.json` carries the run's own),
 *                 a group the run has and the review lacks or the other way round, and pictures that no group
 *                 holds. An empty list is a pass.
 * Depends on:     ./compareFolder, ./compareTakes (`readVerdict`), ./reviewFile; node:fs
 * Source:         new in the kit (picture review, K379).
 */
import { existsSync, readFileSync } from 'node:fs';

import { within } from './compareFolder.js';
import { readVerdict } from './compareTakes.js';
import type { Verdict } from './compareTypes.js';
import {
  saveReview,
  VERDICT_WORDS,
  VERDICTS,
  type Review,
  type ReviewGroup,
  type ReviewVerdict,
} from './reviewFile.js';

const SHORT: Readonly<Record<string, ReviewVerdict>> = {
  kit: "the kit's look",
  wanted: 'wanted change',
  fault: 'fault',
};

export function readReview(dir: string): Review {
  const file = within(dir, 'review.json');
  if (!existsSync(file)) throw new Error(`${dir} has no review.json: the compare did not run`);
  return JSON.parse(readFileSync(file, 'utf8')) as Review;
}

const canon = (word: string): ReviewVerdict | undefined =>
  SHORT[word] ?? VERDICTS.find((v) => v === word);

export function setVerdict(dir: string, id: string, word: string, why: string): void {
  const review = readReview(dir);
  const verdict = canon(word);
  if (verdict === undefined) {
    throw new Error(`"${word}" is not a verdict: ${VERDICT_WORDS}`);
  }
  if (why.trim() === '') throw new Error('a verdict needs one line why');
  if (!review.groups.some((g) => g.id === id)) throw new Error(`no group "${id}" in ${dir}`);
  const groups = review.groups.map((g): ReviewGroup =>
    g.id === id ? { ...g, verdict, why: why.trim() } : g,
  );
  saveReview(dir, { ...review, groups });
}

// How many groups took their verdict over from the earlier review.
export function carryVerdicts(from: string, dir: string): number {
  const [before, now] = [readReview(from), readReview(dir)];
  let carried = 0;
  const groups = now.groups.map((g): ReviewGroup => {
    const old = before.groups.find((o) => o.id === g.id && o.signature === g.signature);
    if (old === undefined || old.verdict === '' || old.verdict === 'fault') return g;
    carried += 1;
    return { ...g, verdict: old.verdict, why: old.why };
  });
  saveReview(dir, { ...now, groups });
  return carried;
}

// What is wrong with the groups' numbers: the count, the ids, the pictures held.
function countProblems(review: Review, run: Verdict): string[] {
  const problems: string[] = [];
  const ids = new Set(review.groups.map((g) => g.id));
  const made = new Set(run.results.flatMap((r) => (r.group === undefined ? [] : [r.group])));
  const expected = run.review?.groups ?? made.size;
  if (review.groups.length !== expected) {
    problems.push(
      `the run has ${String(expected)} groups, the review ${String(review.groups.length)}`,
    );
  }
  for (const id of made)
    if (!ids.has(id)) problems.push(`group ${id} of the run is not in the review`);
  for (const id of ids)
    if (!made.has(id)) problems.push(`group ${id} is in the review and not in the run`);
  const counted = review.groups.reduce((n, g) => n + g.count, 0);
  const changed = run.results.filter((r) => r.kind === 'changed').length;
  if (counted !== changed)
    problems.push(
      `the groups hold ${String(counted)} pictures, the run changed ${String(changed)}`,
    );
  return problems;
}

// What is wrong with a group's verdict, if anything.
function verdictProblem(g: ReviewGroup): string | undefined {
  if (g.verdict === '') return `group ${g.id} (${String(g.count)} pictures) has no verdict`;
  if (canon(g.verdict) === undefined) return `group ${g.id}: "${g.verdict}" is not a verdict`;
  if (g.why.trim() === '') return `group ${g.id} has no line why`;
  if (g.verdict === 'fault') return `group ${g.id} is a fault: fix it and run again`;
  return undefined;
}

export function checkReview(dir: string): string[] {
  const [review, run] = [readReview(dir), readVerdict(dir)];
  const verdicts = review.groups.flatMap((g) => verdictProblem(g) ?? []);
  return [...countProblems(review, run), ...verdicts];
}
