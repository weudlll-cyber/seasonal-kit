/**
 * @file   src/testing/reviewCommand.ts
 * @brief  The command `sk-review` (its logic): the verdicts of a picture review, set, carried over and checked (picture review, K379).
 *
 * Responsibility: `sk-review check <folder>` ends 0 where every group of the run has a verdict and a line why and none is a
 *                 fault, and 1 with the problems, one a line, where not: a report may say "pictures reviewed" only
 *                 when it ends 0, and a workflow job calls it. `sk-review set <folder> <id> <verdict> <why>` writes one
 *                 group's verdict; `sk-review carry <earlier folder> <folder>` takes the verdicts over for the
 *                 groups whose pictures are the same as in the earlier run. A wrong line gets a sentence and the
 *                 usage and ends 2. It writes only `review.json` and `review.md` in the folder.
 * Depends on:     ./reviewCheck, ./reviewFile (`VERDICTS`)
 * Source:         new in the kit (picture review, K379).
 */
import { carryVerdicts, checkReview, setVerdict } from './reviewCheck.js';
import { VERDICTS } from './reviewFile.js';
export const reviewUsage = `usage: sk-review check <folder>
       sk-review set <folder> <group id> <verdict> "<one line why>"
       sk-review carry <earlier folder> <folder>
  <folder>   the compare run's folder (review.json, review.md, sheets/)
  <verdict>  ${VERDICTS.map((v) => `"${v}"`).join(', ')} (or kit, wanted, fault)`;
// `check <folder>`: 0 on a pass, 1 with the problems.
function check(folder, say) {
    const problems = checkReview(folder);
    if (problems.length === 0) {
        say('review: every group has a verdict');
        return 0;
    }
    for (const p of problems)
        say(`review: ${p}`);
    return 1;
}
// The command a line names, with its folder and words; undefined where the line is not one.
function handler(argv, say) {
    const [command, a, b, c, d] = argv;
    if (a === undefined)
        return undefined;
    if (command === 'check')
        return () => check(a, say);
    if (command === 'set' && b !== undefined && c !== undefined && d !== undefined) {
        return () => {
            setVerdict(a, b, c, d);
            say(`review: ${b}: ${c}`);
            return 0;
        };
    }
    if (command === 'carry' && b !== undefined) {
        return () => {
            say(`review: ${String(carryVerdicts(a, b))} groups took their verdict over`);
            return 0;
        };
    }
    return undefined;
}
export function runReview(argv, say) {
    try {
        const run = handler(argv, say);
        if (run === undefined)
            throw new Error('a command and its folder are needed');
        return run();
    }
    catch (error) {
        say(`review: ${error instanceof Error ? error.message : String(error)}`);
        say(reviewUsage);
        return 2;
    }
}
