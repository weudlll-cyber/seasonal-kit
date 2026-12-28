import { FIT_PENDING } from '../refit.js';
import { needsNumber } from './decision.js';
import { stillRunning } from './probeBase.js';
const MOTION_LIMIT_MS = 5000;
// So long must nothing move before the screen counts as still: an animation that starts a little after the last
// one ended (since v0.64.4). That the fit has settled is no matter of this time: the fit says so itself
// (`data-sk-fit-pending`, ../refit, K281), and a look waits for that.
export const MOTION_QUIET_MS = 450;
// The words for a screen that did not come to rest, in the sweep's finding and settle's error.
export const stillMoving = (moving, limit = MOTION_LIMIT_MS) => `still moving after ${String(limit / 1000)} s: ${moving}`;
// So long between two looks at the page.
const STEP_MS = 50;
// One frame of a held page clock, in ms of the page's time.
const FRAME_MS = 16;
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
// One look at the page after its next rendering: whether a fit is on its way and what still runs (null where the page
// cannot list its animations).
async function lookAt(page, excused) {
    await rendered(page);
    const fitting = await page.evaluate(fitOnItsWay, FIT_PENDING);
    return { fitting, moving: await page.evaluate(stillRunning, excused) };
}
// Null when the screen is still; else what was moving when the limit was reached. The limit, the
// quiet moment and the steps are measured here, in the test's process.
export async function motionEnded(page, meant = [], wait = {}) {
    const { limit, quiet, heldClock } = withDefaults(wait);
    for (const m of meant) {
        needsNumber(`the intended motion of "${m.selector}"`, m.decision);
    }
    const excused = meant.map((m) => m.selector);
    const start = Date.now();
    let calmSince = start;
    for (;;) {
        const { fitting, moving } = await lookAt(page, excused);
        if (moving === null)
            return null;
        const now = Date.now();
        // A fit that is on its way counts as moving: the screen is not fitted yet, whatever the animations say.
        if (moving.length > 0 || fitting)
            calmSince = now;
        else if (now - calmSince >= quiet)
            return null;
        if (now - start >= limit)
            return whatWasMoving(moving, fitting, heldClock);
        await pause(page, heldClock && fitting);
    }
}
const withDefaults = ({ limit = MOTION_LIMIT_MS, quiet = MOTION_QUIET_MS, heldClock = false, }) => ({ limit, quiet, heldClock });
// The step between two looks. A held clock gives the page no frame, and the fit runs in one: while it is on its way the
// caller's clock is advanced by one frame, as a person's display would (K288), and only then (`advance`): a held clock
// stays held otherwise.
async function pause(page, advance) {
    if (advance)
        await page.clock.runFor(FRAME_MS);
    await new Promise((done) => setTimeout(done, STEP_MS));
}
// What the limit's finding names: what moved, else the fit on its way, else the starts that never stopped. A fit that
// does not end names the held clock as a possible cause (K288): the fit runs in an animation frame.
function whatWasMoving(moving, fitting, heldClock) {
    if (moving.length > 0)
        return moving.join(', ');
    if (!fitting)
        return 'animations kept starting';
    return heldClock
        ? 'the fit (the held clock was advanced frame by frame and the fit did not end)'
        : 'the fit (if the page clock is held, `page.clock.pauseAt`, no frame comes: pass `{ heldClock: true }` so the wait advances it)';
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
