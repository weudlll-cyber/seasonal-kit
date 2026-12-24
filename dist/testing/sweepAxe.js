import { motionEnded } from './sweepMotion.js';
// What axe checks in a sweep: the WCAG 2.0 to 2.2 A and AA rules, and the two rules about
// landmarks that the docked screen is held to in the kit's own browser check (since v0.39.0).
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
export const AXE_LANDMARK_RULES = ['region', 'landmark-main-is-top-level'];
// In the page: those of the selectors whose element the open phone chat sheet is painted over in
// part. The sheet's own controls are not among them. Self-contained: it goes into the page as
// source text.
export function underOpenSheet(selectors) {
    const sheet = document.querySelector('.sk-chat-dock[data-sk-view="phone"][data-sk-open="true"] .sk-chat-dock-body');
    if (sheet === null)
        return [];
    const over = sheet.getBoundingClientRect();
    return selectors.filter((selector) => {
        const el = document.querySelector(selector);
        if (el === null || sheet.contains(el))
            return false;
        const box = el.getBoundingClientRect();
        const left = Math.max(box.left, over.left);
        const right = Math.min(box.right, over.right);
        const top = Math.max(box.top, over.top);
        const bottom = Math.min(box.bottom, over.bottom);
        if (right - left < 1 || bottom - top < 1)
            return false;
        // The sheet, not something above it, is what is seen where the two meet.
        return sheet.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
    });
}
// In the page: those of the selectors whose element the sign's fade has dimmed (v0.67.4, K239): it came part into the
// strip of a box that says "More below", where the words and the blur lie over it and nobody is to read it. Axe takes
// the element's opacity into the contrast, and a half-faded line cannot pass. Self-contained, as `underOpenSheet`.
export function dimmedBySign(selectors) {
    return selectors.filter((selector) => {
        const el = document.querySelector(selector);
        if (el === null)
            return false;
        const style = getComputedStyle(el);
        return style.animationName.includes('sk-sign-enter') && Number.parseFloat(style.opacity) < 1;
    });
}
// A target of a finding as one selector of this page; null for one inside a frame or a shadow root.
const plain = (target) => target.length === 1 && typeof target[0] === 'string' ? target[0] : null;
// The finding without the controls the open sheet covers in part, and without the text the sign's fade has dimmed.
async function withoutCovered(page, found) {
    if (found.id !== 'target-size' && found.id !== 'color-contrast')
        return found;
    const rule = found.id === 'target-size' ? underOpenSheet : dimmedBySign;
    const selectors = found.nodes.flatMap((node) => plain(node.target) ?? []);
    const covered = new Set(await page.evaluate(rule, selectors));
    return {
        ...found,
        nodes: found.nodes.filter((node) => !covered.has(plain(node.target) ?? '')),
    };
}
// In the page: from now on, note each element on which an animation or a transition begins.
// Self-contained: it goes into the page as source text.
function trackMotion() {
    const moved = [];
    const note = (event) => {
        if (event.target instanceof Element)
            moved.push(event.target);
    };
    for (const type of ['animationstart', 'transitionrun']) {
        document.addEventListener(type, note, true);
    }
    window['__skMotion'] = { moved, note };
}
// In the page: those of the selectors whose element is, or lies inside, one on which motion began
// since `trackMotion`, or has an animation running now; and stops the tracking.
function movedAmong(selectors) {
    const state = window['__skMotion'];
    if (state === undefined)
        return [];
    for (const type of ['animationstart', 'transitionrun']) {
        document.removeEventListener(type, state.note, true);
    }
    delete window['__skMotion'];
    const running = typeof document.getAnimations === 'function'
        ? document
            .getAnimations()
            // A scroll drives some (the sign's fade, v0.67.4): they move with the scroll, not by themselves.
            .filter((a) => !Reflect.has(a.timeline ?? {}, 'source'))
            .map((a) => a.effect?.target)
            .filter((t) => t !== null && t !== undefined)
        : [];
    return selectors.filter((selector) => {
        const el = document.querySelector(selector);
        return el !== null && [...state.moved, ...running].some((part) => part.contains(el));
    });
}
// One axe run on this page, its findings worded, and whether its contrast findings sat on motion.
async function runOnce(page, builder, options, run) {
    const rules = Object.fromEntries(AXE_LANDMARK_RULES.map((id) => [id, { enabled: true }]));
    const tagged = new builder({ page }).options(run.contrastOnly === true
        ? { runOnly: { type: 'rule', values: ['color-contrast'] } }
        : { runOnly: { type: 'tag', values: AXE_TAGS }, rules });
    await page.evaluate(trackMotion);
    const result = await (options.exclude ?? [])
        .reduce((axe, selector) => axe.exclude(selector), tagged)
        .analyze();
    const contrast = result.violations
        .filter((v) => v.id === 'color-contrast')
        .flatMap((v) => v.nodes.flatMap((node) => plain(node.target) ?? []));
    const moved = await page.evaluate(movedAmong, contrast);
    const judged = [];
    for (const found of result.violations)
        judged.push(await withoutCovered(page, found));
    const lines = judged
        .filter((v) => v.nodes.length > 0)
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.map(String).join(' ')).join(', ')}`);
    return { lines, movedContrast: moved.length > 0 };
}
export function axeFinder(builder, options = {}) {
    return async (page, run = {}) => {
        const first = await runOnce(page, builder, options, run);
        if (!first.movedContrast)
            return first.lines;
        // A colour read mid-fade is no colour of the screen: once it is still, look again, and take
        // only what the second look finds.
        await motionEnded(page);
        return (await runOnce(page, builder, options, run)).lines;
    };
}
