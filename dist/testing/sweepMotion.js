import { FIT_PENDING } from '../refit.js';
import { needsNumber } from './decision.js';
const MOTION_LIMIT_MS = 5000;
// So long must nothing move before the screen counts as still: an animation that starts a little after the last
// one ended (since v0.64.4). That the fit has settled is no matter of this time: the fit says so itself
// (`data-sk-fit-pending`, ../refit, K281), and a look waits for that.
export const MOTION_QUIET_MS = 450;
// The words for a screen that did not come to rest, in the sweep's finding and settle's error.
export const stillMoving = (moving, limit = MOTION_LIMIT_MS) => `still moving after ${String(limit / 1000)} s: ${moving}`;
// So long between two looks at the page.
const STEP_MS = 50;
// So long the page may take to render before a look goes on without it: a page that renders nothing (a hidden one)
// never answers. Not a wait the look needs: it goes on at once when the rendering has run.
const RENDER_GUARD_MS = 2000;
// In the page: the next rendering. A resize or a change of content reaches the fit's observers in it, not before the
// test's call returned, so a look straight after `setViewportSize` saw no fit on its way yet (K281). An observer of the
// look's own, made after the fit's, is delivered after them: it says that rendering has run. It needs no clock, which a
// test may hold.
function afterRendering() {
    if (typeof ResizeObserver === 'undefined')
        return Promise.resolve();
    return new Promise((done) => {
        const watch = new ResizeObserver(() => {
            watch.disconnect();
            done();
        });
        watch.observe(document.documentElement);
    });
}
// In the page: whether a fit is on its way, an element carrying the mark `FIT_PENDING` (../refit).
const fitOnItsWay = (mark) => document.querySelector(`[${mark}]`) !== null;
// In the page: what still moves, by name, those declared apart; null where the page cannot list
// its animations. It only reads: no clock and no timer of the page's own, which a test may hold.
function stillRunning(excused) {
    if (typeof document.getAnimations !== 'function')
        return null;
    const partOf = (a) => a.effect?.target ?? null;
    const named = (a) => {
        const part = partOf(a);
        if (part === null)
            return 'an animation';
        return [part.tagName.toLowerCase(), ...[...part.classList].slice(0, 1)].join('.');
    };
    // One that a scroll drives (the foot shadow of a list, v0.67.4) moves with the scroll, never by
    // itself: it is no motion to wait for. Its timeline (a `ScrollTimeline` or a `ViewTimeline`, which the types here do not
    // have) has a `source`; the document's has none. One with no timeline at all (the foot shadow of a box with no
    // child to time it by, or whose last child is not shown: the name finds nothing) stays pending and never moves.
    const byScroll = (a) => a.timeline === null || Reflect.has(a.timeline, 'source');
    return document
        .getAnimations()
        .filter((a) => (a.playState === 'running' || a.pending) &&
        !byScroll(a) &&
        a.effect?.getComputedTiming().endTime !== Infinity &&
        !excused.some((selector) => partOf(a)?.closest(selector)))
        .map(named);
}
// Null when the screen is still; else what was moving when the limit was reached. The limit, the
// quiet moment (since v0.60.3 both can be given: the probe waits for no quiet moment and at most 2 s)
// and the steps are measured here, in the test's process.
export async function motionEnded(page, meant = [], limit = MOTION_LIMIT_MS, quiet = MOTION_QUIET_MS) {
    for (const m of meant) {
        needsNumber(`the intended motion of "${m.selector}"`, m.decision);
    }
    const excused = meant.map((m) => m.selector);
    const start = Date.now();
    let calmSince = start;
    for (;;) {
        await rendered(page);
        const fitting = await page.evaluate(fitOnItsWay, FIT_PENDING);
        const moving = await page.evaluate(stillRunning, excused);
        if (moving === null)
            return null;
        const now = Date.now();
        // A fit that is on its way counts as moving: the screen is not fitted yet, whatever the animations say.
        if (moving.length > 0 || fitting)
            calmSince = now;
        else if (now - calmSince >= quiet)
            return null;
        if (now - start >= limit)
            return whatWasMoving(moving, fitting);
        await new Promise((done) => setTimeout(done, STEP_MS));
    }
}
// What the limit's finding names: what moved, else the fit on its way, else the starts that never stopped.
function whatWasMoving(moving, fitting) {
    if (moving.length > 0)
        return moving.join(', ');
    return fitting ? 'the fit' : 'animations kept starting';
}
// The page has rendered once, or the guard has passed (a page that renders nothing).
async function rendered(page) {
    let guard;
    const late = new Promise((done) => {
        guard = setTimeout(done, RENDER_GUARD_MS);
    });
    try {
        await Promise.race([page.evaluate(afterRendering), late]);
    }
    finally {
        clearTimeout(guard);
    }
}
