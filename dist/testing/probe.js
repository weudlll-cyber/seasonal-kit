import { needsNumber } from './decision.js';
import { BASE } from './probeBase.js';
import { CLIPPED } from './probeClipped.js';
import { BLOCKS } from './probeBlocks.js';
import { COVER } from './probeCover.js';
import { FIXED } from './probeFixed.js';
import { SIGN } from './probeSign.js';
import { RULES } from './probeRules.js';
import { TARGETS } from './probeTargets.js';
import { TEXT } from './probeText.js';
import { WHOLE } from './probeWhole.js';
import { motionEnded, stillMoving } from './sweepMotion.js';
const IN_PAGE = {
    ...RULES,
    ...TARGETS,
    ...TEXT,
    ...FIXED,
    ...SIGN,
    ...CLIPPED,
    ...COVER,
    ...WHOLE,
    ...BLOCKS,
};
// A check's finding, its steps run through without a break.
export function finished(value) {
    if (typeof value?.next !== 'function')
        return value;
    const steps = value;
    let turn = steps.next();
    while (turn.done !== true)
        turn = steps.next();
    return turn.value;
}
// Each finding of the measurement as a check of its own: run at once by `runProbe`, and one by one
// by a played match (./playProbe), which lets the page paint between and inside them (since v0.62.1).
export function checksOf(targetPx, b, r, declared) {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const page = document.scrollingElement ?? document.documentElement;
    const selectors = (parts = []) => parts.map((part) => part.selector);
    return {
        hScroll: () => page.scrollWidth > width + 1,
        outside: function* () {
            const wide = yield* r.wideBoxes(b, width);
            return [...wide, ...(yield* r.edgeBoxes(b, height))];
        },
        cut: () => r.cutText(b),
        smallTargets: () => r.smallTargets(b, targetPx, selectors(declared.intendedTargets)),
        overlaps: () => r.overlaps(b, declared.overlaps ?? []),
        clippedFits: () => r.clippedFits(b),
        fitScrolls: () => r.fitScrolls(b),
        fixedOverlaps: () => r.fixedOverlaps(b),
        collapsedFits: () => r.collapsedParts(b),
        signOverlaps: () => r.signOverlaps(b),
        signJumps: () => r.signJumps(b),
        signWords: () => r.signWords(b),
        coveredParts: () => r.coveredParts(b, r, declared.overlaps ?? []),
        emptyPanels: () => r.emptyPanels(b),
        twinRows: () => r.twinRows(b),
        shortBlocks: () => r.shortBlocks(b),
        textSizes: () => r.offScaleText(b, selectors(declared.intendedTextSizes)),
    };
}
// The whole measurement, as the page runs it (exported for the unit tests, not from the entry).
export function runProbe(targetPx, b = BASE, r = IN_PAGE, declared = {}) {
    const checks = Object.entries(checksOf(targetPx, b, r, declared));
    const found = checks.map(([name, check]) => [name, finished(check())]);
    return Object.fromEntries(found);
}
// Every function the page needs, in one place: their source is what is injected, each as a
// constant of its own name.
const OWN = [finished, checksOf, runProbe];
// One expression: define the parts in the page, then run `call` there.
export function inPage(call) {
    const rules = IN_PAGE;
    const parts = [...Object.entries(BASE), ...Object.entries(rules)];
    const body = [
        ...parts.map(([name, part]) => `const ${name} = ${part.toString()};`),
        ...OWN.map((part) => `const ${part.name} = ${part.toString()};`),
        `const base = { ${Object.keys(BASE).join(', ')} };`,
        `const rules = { ${Object.keys(rules).join(', ')} };`,
    ].join('\n');
    return `(() => {\n${body}\nreturn ${call};\n})()`;
}
// The most the probe waits for a screen to stop moving before it measures it anyway.
const WAIT_MS = 2000;
// What a game declares, checked (every decision has its number) and as the text the page takes.
export function declaredText(meant, declared) {
    for (const m of meant) {
        needsNumber(`the intended overlap of "${m.control}" over "${m.over}"`, m.decision);
    }
    const { intendedTextSizes = [], intendedTargets = [] } = declared;
    for (const [what, parts] of [
        ['text size', intendedTextSizes],
        ['target', intendedTargets],
    ]) {
        for (const part of parts) {
            needsNumber(`the intended ${what} of "${part.selector}"`, part.decision);
        }
    }
    // Only what the page needs: the sweep hands its options over, functions and all.
    return JSON.stringify({ overlaps: meant, intendedTextSizes, intendedTargets });
}
export async function probe(page, targetPx = 44, meant = [], declared = {}) {
    const all = declaredText(meant, declared);
    const { intendedMotion = [] } = declared;
    // What glides or fades is measured where it stops, not on its way (Bingo: rows of a ranked list gliding
    // to new places read as overlapping controls). No quiet moment is waited for: at once where nothing moves.
    const moving = await motionEnded(page, intendedMotion, WAIT_MS, 0);
    const seen = await page.evaluate(inPage(`runProbe(${String(targetPx)}, base, rules, ${all})`));
    return { ...seen, moving: typeof moving === 'string' ? [stillMoving(moving, WAIT_MS)] : [] };
}
export async function wholeCount(page, selector, leading = false) {
    return page.evaluate(inPage(`wholeItems(base, ${JSON.stringify(selector)}, ${String(leading)})`));
}
