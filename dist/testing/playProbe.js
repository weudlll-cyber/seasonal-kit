import { pictureOf } from './compareCapture.js';
import { declaredText, inPage, } from './probe.js';
import { motionEnded } from './sweepMotion.js';
// In the page: the scrollbars there are now, the page's and every box's.
export function scrollbars(b) {
    const over = (el, x, y) => (y && el.scrollHeight > el.clientHeight + 1) || (x && el.scrollWidth > el.clientWidth + 1);
    const page = document.scrollingElement ?? document.documentElement;
    const found = over(page, true, true) ? ['the page has a scrollbar'] : [];
    for (const el of document.body.querySelectorAll('*')) {
        const style = getComputedStyle(el);
        const x = /auto|scroll/.test(style.overflowX);
        const y = /auto|scroll/.test(style.overflowY);
        if ((x || y) && b.shown(el) && over(el, x, y))
            found.push(`${b.nameOf(el)} has a scrollbar`);
    }
    return found;
}
// The expression the page runs: the probe with every rule timed, and the scrollbars.
export function passSource(declared) {
    return inPage(`(() => {
const parts = {};
const timed = Object.fromEntries(Object.entries(rules).map(([name, rule]) => [name, (...args) => {
  const from = performance.now();
  const value = rule(...args);
  parts[name] = (parts[name] ?? 0) + performance.now() - from;
  return value;
}]));
const from = performance.now();
const found = runProbe(44, base, timed, ${declared});
const bars = (${scrollbars.toString()})(base);
return { found, bars, parts, ms: performance.now() - from };
})()`);
}
export function findingsOf(pass) {
    const lists = Object.entries(pass.found).flatMap(([kind, value]) => {
        if (value === true)
            return [{ kind, what: 'the page scrolls sideways' }];
        return Array.isArray(value) ? value.map((what) => ({ kind, what })) : [];
    });
    return [...lists, ...pass.bars.map((what) => ({ kind: 'scrollbar', what }))];
}
export function viewerOf(page, at, declared = {}) {
    const source = passSource(declaredText(declared.overlaps ?? [], declared));
    return {
        ...at,
        async look() {
            const moving = await motionEnded(page, declared.intendedMotion ?? [], 0, 0);
            const pass = await page.evaluate(source);
            return {
                findings: findingsOf(pass),
                moving: typeof moving === 'string',
                ms: pass.ms,
                parts: pass.parts,
            };
        },
        picture: () => pictureOf(page, { type: 'jpeg', quality: 85 }),
        moves: () => page.evaluate(() => document.querySelector('[data-sk-motion]') !== null),
    };
}
