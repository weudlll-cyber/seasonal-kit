/**
 * @file   src/testing/reviewGroups.ts
 * @brief  The differing pictures of a compare run put into groups of the same change (picture review, K379).
 *
 * Responsibility: a group is the pictures of one branch that differ on one screen, under one part of it, in one
 *                 kind of way (./reviewDifference), across every window, theme, root font and mode: one change a
 *                 person needs to look at once. `partUnder(parts, region, picture)` names the part: the smallest
 *                 marked part (a test id, `part:…` or `block:…`, ./captureParts) that holds the changed region,
 *                 else the marked part it overlaps most, else where the page has no marks the region's band
 *                 (`band:top`, `band:middle`, `band:bottom`), and `whole` where the region covers `WHOLE_SHARE` of
 *                 the picture. `groupResults(results)` makes the groups, sorted by screen, part and kind, each with a
 *                 stable id (the words of screen, part and kind, so a later run names the same change the same way)
 *                 and its members, the largest window first. A picture whose change fits no other group is a group
 *                 of one.
 * Depends on:     ./captureTake (`Part`), ./compareTakes (`Result`), ./reviewDifference
 * Source:         new in the kit (picture review, K379).
 */
import type { Part } from './captureTake.js';
import type { Result } from './compareTypes.js';
import type { Difference, Region } from './reviewDifference.js';

export interface Picture {
  readonly width: number;
  readonly height: number;
}

export interface Member {
  readonly size: string;
  readonly scheme: string;
  readonly mode: string;
  readonly pixels: number;
  // The side-by-side image under the verdict's folder.
  readonly image: string;
  readonly take: string;
  readonly file: string;
  // Where the change is in the picture, and the result's own key (take, screen, size, scheme, mode).
  readonly region: Region;
  readonly key: string;
}

export interface Group {
  readonly id: string;
  readonly take: string;
  readonly screen: string;
  readonly part: string;
  readonly difference: Difference;
  readonly members: readonly Member[];
}

const WHOLE_SHARE = 0.6;

const area = (r: Region): number =>
  Math.max(0, r.right - r.left + 1) * Math.max(0, r.bottom - r.top + 1);
const holds = (p: Region, r: Region): boolean =>
  p.left <= r.left && p.top <= r.top && p.right >= r.right && p.bottom >= r.bottom;
const overlap = (p: Region, r: Region): number =>
  area({
    left: Math.max(p.left, r.left),
    top: Math.max(p.top, r.top),
    right: Math.min(p.right, r.right),
    bottom: Math.min(p.bottom, r.bottom),
  });

export function partUnder(
  parts: readonly Part[] | undefined,
  region: Region,
  picture: Picture,
): string {
  if (area(region) >= WHOLE_SHARE * picture.width * picture.height) return 'whole';
  const marked = parts ?? [];
  const inside = marked.filter((p) => holds(p, region)).sort((a, b) => area(a) - area(b))[0];
  if (inside !== undefined) return inside.name;
  const near = marked
    .filter((p) => overlap(p, region) > 0)
    .sort((a, b) => overlap(b, region) - overlap(a, region) || area(a) - area(b))[0];
  if (near !== undefined) return near.name;
  return `band:${bandOf((region.top + region.bottom) / 2 / picture.height)}`;
}

// The third of the picture a height (0 to 1) is in.
function bandOf(height: number): string {
  if (height < 1 / 3) return 'top';
  return height < 2 / 3 ? 'middle' : 'bottom';
}

const words = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// The width and height of a size name: "412x915@2.625" is 412 by 915.
export const windowOf = (size: string): { width: number; height: number } => {
  const [width, height] = size.split('@')[0]?.split('x').map(Number) ?? [0, 0];
  return { width: width ?? 0, height: height ?? 0 };
};

const byWindow = (a: Member, b: Member): number =>
  windowOf(b.size).width - windowOf(a.size).width ||
  windowOf(b.size).height - windowOf(a.size).height ||
  a.scheme.localeCompare(b.scheme) ||
  a.mode.localeCompare(b.mode) ||
  a.file.localeCompare(b.file);

// The key a changed result is told apart by, the same one the members carry.
export const placeOf = (r: Pick<Result, 'take' | 'screen' | 'size' | 'scheme' | 'mode'>): string =>
  [r.take, r.screen, r.size, r.scheme, r.mode].join('|');

export function groupResults(results: readonly Result[]): Group[] {
  const found = new Map<string, Group & { members: Member[] }>();
  for (const r of results) {
    if (r.kind !== 'changed' || r.image === undefined) continue;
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
  const sorted = [...found.values()].sort(
    (a, b) =>
      a.take.localeCompare(b.take) ||
      a.screen.localeCompare(b.screen) ||
      a.part.localeCompare(b.part) ||
      a.difference.localeCompare(b.difference),
  );
  const taken = new Set<string>();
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
