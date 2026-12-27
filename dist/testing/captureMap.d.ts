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
    readonly screens: readonly string[];
    readonly unmapped: readonly string[];
}
export declare function screensFor(map: readonly MapEntry[], changed: readonly string[], all: readonly string[]): Choice;
