export const TIMING = {
    probeMs: 5000,
    tickMs: 500,
    holdMs: 1000,
    endMs: 5000,
    maxMs: 900_000,
};
const FRAMES = 6;
const FRAME_GAP_MS = 150;
// Where a finding is, its names and numbers taken out: the same fault at the same place is one.
export const placeOf = (what) => what.replace(/"[^"]*"/g, '').replace(/\d+(\.\d+)?/g, '#');
const slowest = (parts) => {
    const [top] = Object.entries(parts).sort((a, b) => b[1] - a[1]);
    return top === undefined ? '' : `${top[0]} ${top[1].toFixed(0)} ms`;
};
const since = (s) => s.clock.now() - s.start;
const where = (s, w, at = since(s)) => ({
    role: w.viewer.role,
    window: w.viewer.window,
    phase: s.phase,
    at,
});
async function probeOne(s, w) {
    const at = since(s);
    const look = await w.viewer.look();
    const total = Object.values(look.parts).reduce((sum, ms) => sum + ms, 0);
    s.record.costs.push({
        window: w.viewer.window,
        ms: look.ms,
        total,
        slowest: slowest(look.parts),
    });
    let shot;
    for (const seen of look.findings) {
        const key = `${seen.kind}|${placeOf(seen.what)}`;
        const index = w.known.get(key);
        const earlier = index === undefined ? undefined : s.record.findings[index];
        if (index !== undefined && earlier !== undefined) {
            // Seen again at rest: it is no passing state of a motion.
            if (earlier.moving && !look.moving)
                s.record.findings[index] = { ...earlier, moving: false };
            continue;
        }
        shot ??= await w.viewer.picture();
        w.known.set(key, s.record.findings.length);
        s.record.findings.push({ ...where(s, w, at), ...seen, moving: look.moving, picture: shot });
    }
}
const probeAll = async (s) => {
    await Promise.all(s.watches.map((w) => probeOne(s, w)));
};
async function holdAll(s) {
    await Promise.all(s.watches.map(async (w) => {
        w.held = { picture: await w.viewer.picture(), at: since(s) };
    }));
}
function keepEnds(s) {
    for (const w of s.watches) {
        if (w.held === undefined)
            continue;
        const { picture, at } = w.held;
        s.record.pictures.push({ ...where(s, w, at), when: 'end', picture });
    }
}
async function enter(s, phase) {
    s.phase = phase;
    s.record.phases.push(phase);
    await Promise.all(s.watches.map(async (w) => {
        const picture = await w.viewer.picture();
        w.held = { picture, at: since(s) };
        s.record.pictures.push({ ...where(s, w), when: 'change', picture });
    }));
    await probeAll(s);
}
async function sequence(s, w, at) {
    const pictures = [];
    for (let i = 0; i < FRAMES; i += 1) {
        pictures.push(await w.viewer.picture());
        await s.clock.sleep(FRAME_GAP_MS);
    }
    s.record.frames.push({ ...at, pictures });
}
// A frame sequence of every viewer on which something began to move, taken beside the loop.
async function watchMotion(s) {
    await Promise.all(s.watches.map(async (w) => {
        const moves = await w.viewer.moves();
        const began = moves && !w.moving;
        w.moving = moves;
        if (began)
            s.running.push(sequence(s, w, where(s, w)));
    }));
}
// A finding about the match itself, on the first viewer's picture.
async function note(s, kind, what) {
    const [w] = s.watches;
    if (w === undefined)
        return;
    const picture = await w.viewer.picture();
    s.record.findings.push({ ...where(s, w), kind, what, moving: false, picture });
}
async function follow(s, match, timing) {
    const end = match.phases.at(-1);
    let nextProbe = s.clock.now() + timing.probeMs;
    let changedAt = s.clock.now();
    let heldAt = s.clock.now();
    for (;;) {
        await s.clock.sleep(timing.tickMs);
        const phase = await match.phase();
        if (phase !== s.phase) {
            keepEnds(s);
            await enter(s, phase);
            changedAt = s.clock.now();
        }
        if (s.clock.now() >= nextProbe) {
            await probeAll(s);
            nextProbe = Math.max(nextProbe + timing.probeMs, s.clock.now());
        }
        await watchMotion(s);
        if (s.clock.now() - heldAt >= timing.holdMs) {
            heldAt = s.clock.now();
            await holdAll(s);
        }
        if (s.phase === end && s.clock.now() - changedAt >= timing.endMs)
            return;
        if (since(s) >= timing.maxMs) {
            await note(s, 'match', `the match did not end within ${String(timing.maxMs / 1000)} s`);
            return;
        }
    }
}
export async function playLoop(viewers, match, timing, clock) {
    const record = { findings: [], pictures: [], frames: [], costs: [], phases: [] };
    const watches = viewers.map((viewer) => ({
        viewer,
        held: undefined,
        moving: false,
        known: new Map(),
    }));
    const s = { record, watches, clock, start: clock.now(), phase: '', running: [] };
    await enter(s, await match.phase());
    await match.start();
    s.start = clock.now();
    await follow(s, match, timing);
    await Promise.all(s.running);
    await probeAll(s);
    await holdAll(s);
    keepEnds(s);
    for (const phase of match.phases.filter((p) => !record.phases.includes(p))) {
        await note(s, 'match', `the phase "${phase}" never came`);
    }
    return record;
}
