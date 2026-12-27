/**
 * @file   src/testing/captureMap.ts
 * @brief  Which screens show a changed source file: the map `capture` uses to take only what a change
 *         can have altered (test tools, step 2).
 *
 * Responsibility: `screensFor(map, changed)` answers the screens to take for a list of changed files.
 *                 The map is kept next to the screens list: an array of `{ files, screens }`, where `files`
 *                 are globs (`*` is one path part, `**` any depth) and `screens` the names of the screens
 *                 that show them; an entry with no screens says "these files show nothing" (docs, tests).
 *                 A changed file that no entry names is an unknown: it shows up in `unmapped`, and the
 *                 answer is then every screen, because a file nobody mapped may be shown anywhere. The
 *                 caller prints `unmapped` so the map is completed.
 * Depends on:     nothing
 * Source:         new in the kit (test tools, step 2).
 */

export interface MapEntry {
  readonly files: readonly string[];
  readonly screens: readonly string[];
}

export interface Choice {
  // The names of the screens to take, in the order of `all`.
  readonly screens: readonly string[];
  // Changed files no entry names: the reason `screens` is then all of them.
  readonly unmapped: readonly string[];
}

// A glob as a pattern for a whole path: `**` crosses folders, `*` and `?` stay inside one part.
function patternOf(glob: string): RegExp {
  const source = glob
    .split(/(\*\*\/|\*\*|\*|\?)/)
    .map((part) => {
      if (part === '**/') return '(?:.*/)?';
      if (part === '**') return '.*';
      if (part === '*') return '[^/]*';
      if (part === '?') return '[^/]';
      return part.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    })
    .join('');
  return new RegExp(`^${source}$`);
}

// The path as git prints it: forward slashes, no leading "./".
const normal = (file: string): string => file.replace(/\\/g, '/').replace(/^\.\//, '');

export function screensFor(
  map: readonly MapEntry[],
  changed: readonly string[],
  all: readonly string[],
): Choice {
  // A screen the map names that is not in the list is a typo, and would silently take nothing.
  const missing = map.flatMap((entry) => entry.screens).filter((name) => !all.includes(name));
  if (missing.length > 0)
    throw new Error(`the screen map names unknown screens: ${missing.join(', ')}`);
  const patterns = map.map((entry) => ({ ...entry, tests: entry.files.map(patternOf) }));
  const wanted = new Set<string>();
  const unmapped: string[] = [];
  for (const raw of changed) {
    const file = normal(raw);
    const hits = patterns.filter((entry) => entry.tests.some((test) => test.test(file)));
    if (hits.length === 0) unmapped.push(file);
    for (const hit of hits) for (const screen of hit.screens) wanted.add(screen);
  }
  return {
    screens: unmapped.length > 0 ? all : all.filter((name) => wanted.has(name)),
    unmapped,
  };
}
