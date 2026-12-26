import { needsNumber } from './decision.js';
const MOTION_LIMIT_MS = 5000;
// So long must nothing move before the screen counts as still: past the fit's second look after a
// resize (./fit looks again a frame after a change), which may lay a game's parts out anew (since v0.64.4).
export const MOTION_QUIET_MS = 450;
// The words for a screen that did not come to rest, in the sweep's finding and settle's error.
export const stillMoving = (moving, limit = MOTION_LIMIT_MS) => `still moving after ${String(limit / 1000)} s: ${moving}`;
// So long between two looks at the page.
const STEP_MS = 50;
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
        const moving = await page.evaluate(stillRunning, excused);
        if (moving === null)
            return null;
        const now = Date.now();
        if (moving.length > 0)
            calmSince = now;
        else if (now - calmSince >= quiet)
            return null;
        if (now - start >= limit) {
            return moving.length > 0 ? moving.join(', ') : 'animations kept starting';
        }
        await new Promise((done) => setTimeout(done, STEP_MS));
    }
}
