const WHOLE_SHARE = 0.6;
const area = (r) => Math.max(0, r.right - r.left + 1) * Math.max(0, r.bottom - r.top + 1);
const holds = (p, r) => p.left <= r.left && p.top <= r.top && p.right >= r.right && p.bottom >= r.bottom;
const overlap = (p, r) => area({
    left: Math.max(p.left, r.left),
    top: Math.max(p.top, r.top),
    right: Math.min(p.right, r.right),
    bottom: Math.min(p.bottom, r.bottom),
});
export function partUnder(parts, region, picture) {
    if (area(region) >= WHOLE_SHARE * picture.width * picture.height)
        return 'whole';
    const marked = parts ?? [];
    const inside = marked.filter((p) => holds(p, region)).sort((a, b) => area(a) - area(b))[0];
    if (inside !== undefined)
        return inside.name;
    const near = marked
        .filter((p) => overlap(p, region) > 0)
        .sort((a, b) => overlap(b, region) - overlap(a, region) || area(a) - area(b))[0];
    if (near !== undefined)
        return near.name;
    return `band:${bandOf((region.top + region.bottom) / 2 / picture.height)}`;
}
// The third of the picture a height (0 to 1) is in.
function bandOf(height) {
    if (height < 1 / 3)
        return 'top';
    return height < 2 / 3 ? 'middle' : 'bottom';
}
const words = (text) => text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
// The width and height of a size name: "412x915@2.625" is 412 by 915.
export const windowOf = (size) => {
    const [width, height] = size.split('@')[0]?.split('x').map(Number) ?? [0, 0];
    return { width: width ?? 0, height: height ?? 0 };
};
const byWindow = (a, b) => windowOf(b.size).width - windowOf(a.size).width ||
    windowOf(b.size).height - windowOf(a.size).height ||
    a.scheme.localeCompare(b.scheme) ||
    a.mode.localeCompare(b.mode) ||
    a.file.localeCompare(b.file);
// The key a changed result is told apart by, the same one the members carry.
export const placeOf = (r) => [r.take, r.screen, r.size, r.scheme, r.mode].join('|');
export function groupResults(results) {
    const found = new Map();
    for (const r of results) {
        if (r.kind !== 'changed' || r.image === undefined)
            continue;
        const [part, difference] = [r.part ?? 'whole', r.difference ?? 'shape'];
        const key = [r.take, r.screen, part, difference].join('\u0000');
        const group = found.get(key) ?? {
            id: '',
            take: r.take,
            screen: r.screen,
            part,
            difference,
            members: [],
        };
        group.members.push({
            size: r.size,
            scheme: r.scheme,
            mode: r.mode,
            pixels: r.pixels ?? 0,
            image: r.image,
            take: r.take,
            file: r.image.split('/').pop() ?? '',
            region: r.region ?? { left: 0, top: 0, right: 0, bottom: 0 },
            key: placeOf(r),
        });
        found.set(key, group);
    }
    const sorted = [...found.values()].sort((a, b) => a.take.localeCompare(b.take) ||
        a.screen.localeCompare(b.screen) ||
        a.part.localeCompare(b.part) ||
        a.difference.localeCompare(b.difference));
    const taken = new Set();
    return sorted.map((g) => {
        const base = words(`${g.screen} ${g.part} ${g.difference}`);
        let [id, n] = [base, 2];
        while (taken.has(id)) {
            id = `${base}-${String(n)}`;
            n += 1;
        }
        taken.add(id);
        return { ...g, id, members: [...g.members].sort(byWindow) };
    });
}
