const TONE_MAX = 110;
const SHIFT_MAX = 64;
const SHIFT_SHARE = 0.9;
const SAMPLES = 1500;
// Two pixels are the same where no channel is more than this apart (the anti-aliasing fringe is under it).
const SAME = 16;
// The byte of a pixel.
const at = (r, x, y) => (y * r.width + x) * 4;
// The largest difference of one channel between the pixel at byte `i` of `a` and the one at byte `j` of `b`.
const gapAt = (a, i, b, j) => {
    let gap = 0;
    for (let c = 0; c < 3; c += 1) {
        gap = Math.max(gap, Math.abs((a.data[i + c] ?? 0) - (b.data[j + c] ?? 0)));
    }
    return gap;
};
// The largest difference of one channel anywhere in the region (both pictures the same size).
function largestGap(a, b, r) {
    let gap = 0;
    for (let y = r.top; y <= r.bottom; y += 1) {
        for (let x = r.left; x <= r.right; x += 1) {
            gap = Math.max(gap, gapAt(a, at(a, x, y), b, at(a, x, y)));
        }
    }
    return gap;
}
// Edge points of the old picture in the region: a pixel unlike the one to its right or below it. Every n-th,
// so there are about SAMPLES of them.
function edgePoints(a, r) {
    const all = [];
    for (let y = r.top; y < Math.min(r.bottom, a.height - 2); y += 1) {
        for (let x = r.left; x < Math.min(r.right, a.width - 2); x += 1) {
            const here = at(a, x, y);
            if (gapAt(a, here, a, at(a, x + 1, y)) > SAME || gapAt(a, here, a, at(a, x, y + 1)) > SAME) {
                all.push([x, y]);
            }
        }
    }
    const step = Math.max(1, Math.floor(all.length / SAMPLES));
    return all.filter((_, i) => i % step === 0);
}
// Whether the old picture's point is found again in the new one at the offset.
const found = (a, b, [x, y], [dx, dy]) => x + dx >= 0 &&
    y + dy >= 0 &&
    x + dx < b.width &&
    y + dy < b.height &&
    gapAt(a, at(a, x, y), b, at(b, x + dx, y + dy)) <= SAME;
// Whether the region's edges are found again in the new picture, all moved by one step along one axis.
function moved(a, b, r) {
    const points = edgePoints(a, r);
    if (points.length === 0)
        return false;
    for (let d = 1; d <= SHIFT_MAX; d += 1) {
        for (const offset of [
            [0, d],
            [0, -d],
            [d, 0],
            [-d, 0],
        ]) {
            const share = points.filter((p) => found(a, b, p, offset)).length / points.length;
            if (share >= SHIFT_SHARE)
                return true;
        }
    }
    return false;
}
export function classify(a, b, region) {
    if (a.width !== b.width || a.height !== b.height)
        return 'size';
    if (largestGap(a, b, region) < TONE_MAX)
        return 'tone';
    return moved(a, b, region) ? 'shift' : 'shape';
}
