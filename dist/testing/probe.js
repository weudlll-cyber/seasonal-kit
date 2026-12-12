import { needsNumber } from './decision.js';
import { BASE } from './probeBase.js';
import { FIXED } from './probeFixed.js';
import { SIGN } from './probeSign.js';
import { RULES } from './probeRules.js';
import { TARGETS } from './probeTargets.js';
import { TEXT } from './probeText.js';
import { motionEnded, stillMoving } from './sweepMotion.js';
// True when a box between the element and the root, the root included, scrolls: its content is
// reachable.
function clipsInside(el, root) {
    for (let a = el.parentElement; a !== null; a = a.parentElement) {
        const style = getComputedStyle(a);
        if (/auto|scroll/.test(`${style.overflowX} ${style.overflowY}`))
            return true;
        if (a === root)
            break;
    }
    return false;
}
// How far the font of a first line stands above its line box: half of what the text's box is
// taller than the line height. None where the line height is `normal`.
function ascentRise(el, first) {
    const line = Number.parseFloat(getComputedStyle(el).lineHeight);
    return line > 0 ? Math.max(0, (first.bottom - first.top - line) / 2) : 0;
}
// The first part of a fitted root that reaches outside its padding box, where `overflow: hidden`
// cuts. Content that only runs into the root's own padding is still seen, so it does not count.
function outsideOf(b, root) {
    const box = root.getBoundingClientRect();
    // The root's client box is in page px, its rect in window px: one unit under a page zoom.
    const u = b.unit(root);
    const left = box.left + root.clientLeft * u;
    const top = box.top + root.clientTop * u;
    for (const el of root.querySelectorAll('*')) {
        if (!b.shown(el))
            continue;
        const past = (r, above = 0) => r.left < left - 1.5 ||
            r.top < top - 1.5 - above ||
            r.right > left + root.clientWidth * u + 1.5 ||
            r.bottom > top + root.clientHeight * u + 1.5;
        const [first, ...rest] = b.textBoxes(el);
        const own = b.drawnBox(el);
        const rise = first === undefined ? 0 : ascentRise(el, first);
        // An inline element's own box is as high as its font, like its first line's.
        const inline = getComputedStyle(el).display === 'inline';
        const over = (own !== null && past(own, inline ? rise : 0)) ||
            rest.some((r) => past(r)) ||
            (first !== undefined && past(first, rise));
        if (over && !clipsInside(el, root))
            return b.nameOf(el);
    }
    return null;
}
function clippedFits(b) {
    return [...document.body.querySelectorAll('[data-sk-fit-scale]')].flatMap((root) => {
        const part = b.shown(root) ? outsideOf(b, root) : null;
        return part === null ? [] : [`${b.nameOf(root)} cuts ${part}`];
    });
}
// Fitted screens that scroll where the guarantee says they fit: a desktop window of 1024x600 or
// more at the default root font (K168). Counted by the box that scrolls, the page's included.
function fitScrolls(b) {
    const html = document.documentElement;
    const plain = parseFloat(getComputedStyle(html).fontSize) <= 16;
    const room = window.innerWidth >= 1024 && window.innerHeight >= 600;
    if (!plain || !room || html.getAttribute('data-sk-view') === 'phone')
        return [];
    return [...document.querySelectorAll('[data-sk-fit="scroll"]')].map((e) => `${b.nameOf(e)} scrolls`);
}
// The whole measurement, as the page runs it (exported for the unit tests, not from the entry).
export function runProbe(targetPx, b = BASE, r = { ...RULES, ...TARGETS, ...TEXT, ...FIXED, ...SIGN }, declared = {}) {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const page = document.scrollingElement ?? document.documentElement;
    const cut = [...document.body.querySelectorAll('*')].flatMap((el) => {
        if (!b.shown(el))
            return [];
        const boxes = b.textBoxes(el);
        return boxes.length > 0 && r.isCut(b, el, boxes) ? [b.marked(el, b.nameOf(el))] : [];
    });
    return {
        hScroll: page.scrollWidth > width + 1,
        outside: [...r.wideBoxes(b, width), ...r.edgeBoxes(b, height)],
        cut,
        smallTargets: r.smallTargets(b, targetPx, (declared.intendedTargets ?? []).map((part) => part.selector)),
        overlaps: r.overlaps(b, declared.overlaps ?? []),
        clippedFits: clippedFits(b),
        fitScrolls: fitScrolls(b),
        fixedOverlaps: r.fixedOverlaps(b),
        collapsedFits: r.collapsedParts(b),
        signOverlaps: r.signOverlaps(b),
        signJumps: r.signJumps(b),
        signWords: r.signWords(b),
        textSizes: r.offScaleText(b, (declared.intendedTextSizes ?? []).map((part) => part.selector)),
    };
}
// Every function the page needs, in one place: their source is what is injected, each as a
// constant of its own name.
const OWN = [clipsInside, ascentRise, outsideOf, clippedFits, fitScrolls, runProbe];
// One expression: define the parts in the page, then run `call` there.
export function inPage(call) {
    const rules = { ...RULES, ...TARGETS, ...TEXT, ...FIXED, ...SIGN };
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
