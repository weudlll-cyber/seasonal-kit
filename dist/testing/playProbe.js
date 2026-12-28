import { pictureOf } from './compareCapture.js';
import { declaredText, inPage, TARGET_PX, } from './probe.js';
import { motionEnded } from './sweepMotion.js';
// In the page: the scrollbars there are now, the page's and every box's.
export function* scrollbars(b) {
    const over = (el, x, y) => (y && el.scrollHeight > el.clientHeight + 1) || (x && el.scrollWidth > el.clientWidth + 1);
    const page = document.scrollingElement ?? document.documentElement;
    const found = over(page, true, true) ? ['the page has a scrollbar'] : [];
    for (const el of document.body.querySelectorAll('*')) {
        yield;
        const style = getComputedStyle(el);
        const x = /auto|scroll/.test(style.overflowX);
        const y = /auto|scroll/.test(style.overflowY);
        if ((x || y) && b.shown(el) && over(el, x, y))
            found.push(`${b.nameOf(el)} has a scrollbar`);
    }
    return found;
}
// How long the checks may run on before the page gets its turn: little beside `SLICE_BUDGET_MS`
// (./playLoop), which a slice may not pass, long enough that a small screen is measured in one go.
const SLICE_MS = 10;
// The expression the page runs: the probe's checks (./probe `checksOf`) and the scrollbars, one
// after another, each timed; once they have held the page for `SLICE_MS` it paints and answers
// before they go on, between two checks or, in a check that goes through many elements, between two
// of them (since v0.63.0). What a pass holds the page for is its longest slice, not the sum (since
// v0.62.1, BACKLOG 167).
export function passSource(declared) {
    return inPage(`(async () => {
const steps = { ...checksOf(${String(TARGET_PX)}, base, rules, ${declared}), bars: () => (${scrollbars.toString()})(base) };
const found = {};
const parts = {};
// A task of its own, so the page paints and answers in between. By a message and no timer: a timer
// waits a few ms each time, and a test clock a game installs would never let it fire.
const free = () => new Promise((done) => {
  const channel = new MessageChannel();
  channel.port1.onmessage = () => { channel.port1.close(); done(); };
  channel.port2.postMessage(0);
});
// The slice that is running since began, and the check that is running since at.
let longest = 0;
let began = performance.now();
let at = began;
let own = 0;
const pause = async () => {
  const now = performance.now();
  if (now - began < ${String(SLICE_MS)}) return;
  longest = Math.max(longest, now - began);
  own += now - at;
  await free();
  began = performance.now();
  at = began;
};
for (const [name, step] of Object.entries(steps)) {
  await pause();
  own = 0;
  at = performance.now();
  let value = step();
  if (typeof value?.next === 'function') {
    let turn = value.next();
    while (!turn.done) {
      await pause();
      turn = value.next();
    }
    value = turn.value;
  }
  found[name] = value;
  parts[name] = own + performance.now() - at;
}
longest = Math.max(longest, performance.now() - began);
base.forgetBoxes();
const { bars, ...rest } = found;
return { found: rest, bars, parts, ms: longest };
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
    const shoot = () => pictureOf(page, { type: 'jpeg', quality: 85 });
    return {
        ...at,
        async look() {
            const running = await motionEnded(page, declared.intendedMotion ?? [], {
                limit: 0,
                quiet: 0,
            });
            const before = (await moves(page)) || typeof running === 'string';
            // The boxes are read here and judged in the pass after the picture (a frame or more later): a part whose box
            // has moved by then is in motion whatever drives it, and is not judged (K287, ./probeBase `inMotion`).
            await page.evaluate(inPage('base.noteBoxes()'));
            // Taken before the measurement, so the picture of a finding shows the page as it moved.
            const picture = before ? await shoot() : undefined;
            const pass = await page.evaluate(source);
            return {
                findings: findingsOf(pass),
                // A motion that began during the measurement counts too.
                moving: before || (await moves(page)),
                ...(picture === undefined ? {} : { picture }),
                ms: pass.ms,
                parts: pass.parts,
            };
        },
        picture: shoot,
        moves: () => moves(page),
    };
}
// True while the game marks a part as moving: the page-level answer of the same mark `inMotion` reads per part (K287).
const moves = (page) => page.evaluate(() => document.querySelector('[data-sk-motion]') !== null);
