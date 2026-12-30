/**
 * @file   src/testing/compareTakesCommand.ts
 * @brief  The command `sk-compare takes`: two or more takes set against each other, and against the night
 *         before (test tools, step 2).
 *
 * Responsibility: `runTakes(argv, say)` is `sk-compare takes <label>=<folder> <label>=<folder> ... --out <folder>
 *                 [--night <folder of the night before's verdict>]`. The first take is the base (master), the
 *                 others are branches; it reads their `take.json`, writes `verdict.md`, `verdict.json` and the
 *                 images of the changed pictures under `--out`, says the counts and the changed pictures, and
 *                 with `--night` also what is NEW, GONE and STAYED against that verdict. It ends 0 where
 *                 nothing changed and 1 where a picture did, so a job can fail on it; a wrong line gets a
 *                 sentence and the usage and ends 2. It writes only under `--out`.
 * Depends on:     ./compareTakes; node:util
 * Source:         new in the kit (test tools, step 2).
 */
import { parseArgs } from 'node:util';
import { compareTakes, readVerdict } from './compareTakes.js';
export const takesUsage = `usage: sk-compare takes <label>=<folder> <label>=<folder> [<label>=<folder> ...] --out <folder> [--night <folder>]
  <label>=<folder>  a take (the folder \`capture\` wrote): the first is the base, the others are compared with it
  --out             where the verdict (verdict.md, verdict.json) and the images of changed pictures go
  --night           the folder of the night before's verdict: what is NEW, GONE and STAYED against it`;
// "label=folder" as a take: the label has no "=" and no separator.
function takeOf(text) {
    const at = text.indexOf('=');
    const [label, dir] = [text.slice(0, at), text.slice(at + 1)];
    if (at < 1 || dir === '' || /[\\/]/.test(label)) {
        throw new Error(`"${text}" is not <label>=<folder>`);
    }
    return { label, dir };
}
export function runTakes(argv, say) {
    try {
        const { values, positionals } = parseArgs({
            args: [...argv],
            options: { out: { type: 'string' }, night: { type: 'string' }, help: { type: 'boolean' } },
            allowPositionals: true,
        });
        if (values.help === true) {
            say(takesUsage);
            return 0;
        }
        if (values.out === undefined)
            throw new Error('--out is where the verdict goes');
        const before = values.night === undefined ? undefined : readVerdict(values.night);
        const verdict = compareTakes(positionals.map(takeOf), values.out, before);
        const changed = verdict.results.filter((r) => r.kind === 'changed');
        say(`Verdict: ${values.out}`);
        say(`Changed ${String(changed.length)}, not comparable ${String(verdict.results.filter((r) => r.kind === 'notComparable').length)}, of ${String(verdict.results.length)}`);
        for (const r of changed) {
            say(`  ${r.take}: ${r.screen} @ ${r.size} ${r.scheme} ${r.mode}: ${String(r.pixels ?? 0)} px`);
        }
        if (verdict.night !== undefined) {
            const { new: fresh, gone, stayed } = verdict.night;
            say(`Against the night before: new ${String(fresh.length)}, gone ${String(gone.length)}, stayed ${String(stayed.length)}`);
        }
        return changed.length > 0 ? 1 : 0;
    }
    catch (error) {
        say(`compare: ${error instanceof Error ? error.message : String(error)}`);
        say(takesUsage);
        return 2;
    }
}
