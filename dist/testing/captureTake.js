/**
 * @file   src/testing/captureTake.ts
 * @brief  A take on disk: the folder `capture` writes and `compare` reads (test tools, step 2).
 *
 * Responsibility: a take is one folder with `take.json` (the list of its pictures) and the PNGs it names,
 *                 `<screen>__<size>__<scheme>[__embedded].png`. `fileOf` names a picture, `readTake` reads
 *                 the list (an error where the take did not run), `writeTake` writes it, and `earlierEntries`
 *                 returns what a first call left in the folder for a second call to add to, refusing a screen
 *                 name given twice (two screens of one name would be one file). A picture that could not be
 *                 taken, or that changes by itself, carries `notComparable` with the reason and no file's
 *                 content is relied on.
 * Depends on:     ./compareFolder (`within`), ./screens (types); node:fs
 * Source:         `captures.json`, `fileOf` and `earlierEntries` of the former `compareCapture.ts` and
 *                 `compareEntries.ts` (K140, v0.52.1), with the scheme and the mode added (test tools, step 2).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { within } from './compareFolder.js';
import { sizeName } from './screens.js';
// The name of the list in a take's folder.
export const TAKE_FILE = 'take.json';
export function fileOf(screen, size, scheme, mode) {
    const name = screen
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    return `${name}__${sizeName(size)}__${scheme}${mode === 'embedded' ? '__embedded' : ''}.png`;
}
// The key a picture is told apart by: the same screen, size, scheme and mode in two takes are one picture.
export const keyOf = (e) => `${e.screen} @ ${e.size} ${e.scheme}${e.mode === 'embedded' ? ' embedded' : ''}`;
export function readTake(dir) {
    const file = within(dir, TAKE_FILE);
    if (!existsSync(file))
        throw new Error(`${dir} has no ${TAKE_FILE}: the capture did not run`);
    return JSON.parse(readFileSync(file, 'utf8'));
}
export function writeTake(dir, entries) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(within(dir, TAKE_FILE), JSON.stringify(entries, null, 2));
}
export function earlierEntries(out, screens) {
    const before = existsSync(within(out, TAKE_FILE)) ? readTake(out) : [];
    const seen = new Set(before.map((e) => e.screen));
    const twice = new Set();
    for (const { name } of screens) {
        if (seen.has(name))
            twice.add(name);
        seen.add(name);
    }
    if (twice.size > 0) {
        throw new Error(`screen names given twice: ${[...twice].join(', ')}: a name must be unique across all the calls into one folder`);
    }
    return before;
}
