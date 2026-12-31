/**
 * @file   src/testing/playCompare.ts
 * @brief  A played match against the previous one of the same game and branch: what is NEW, GONE
 *         and STAYED (owner decision of 2026-12-13: a repair must not create a new fault).
 *
 * Responsibility: `compareRuns(before, now)` matches findings by their role, window, kind and place:
 *                 the words without names and numbers (./playPlace `placeOf`), so a part that moved
 *                 by some px stays the same finding, and the screen they name (`[testid]`), or the
 *                 phase where they name none. In a list the place is the row's (since v0.64.0), not
 *                 the name a test id carries. Only what both runs watched is compared: the roles and
 *                 windows, and the phases, so a run of one window or one cut short calls nothing
 *                 gone that it never looked at. Findings seen only while something moved are a class
 *                 of their own (since v0.64.0). `compareText(comparison, branch, previous, link)` is the
 *                 tables and the counts by kind, as Markdown (`previous` false says there was no run to
 *                 compare with; `link` gives a finding's picture). Findings are matched by place, or
 *                 by family (K316, `SK_PLAY_BY`): the screen, kind and place without role, window and
 *                 phase; `basisOf` words what the run was set against (`SK_PLAY_AGAINST`). `runsIn(folder, branch)` keeps the
 *                 last run of each branch in `history/` under the run's folder, which a new run leaves
 *                 standing; `branchOf(folder)` reads the checked-out branch.
 * Depends on:     ./playLoop (types), ./playPage (`matchTime`), ./playPlace (`MATCH`, `placeOf`);
 *                 node:fs, node:path
 * Source:         new in the kit.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { matchTime } from './playPage.js';
import { MATCH, placeOf } from './playPlace.js';
export const viewerKey = (f) => `${f.role}|${f.window}`;
// A test id and the element it names, as ./probeBase writes them: `[standing-Anna] li.rank-row`.
const NAMED = /\[([^\]-]+)-([^\]]+)\]( [a-z][\w.-]*)?/g;
const family = (prefix, element = '') => `[${prefix}-*]${element}`;
// The rows of a list carry their item in the test id, and another run plays other items: three or more
// ids of one start on the same element are taken as one row, `[standing-*] li.rank-row`.
function rowsOf(findings) {
    const ids = new Map();
    for (const f of findings) {
        for (const [, prefix = '', rest = '', element] of f.what.matchAll(NAMED)) {
            const name = family(prefix, element);
            ids.set(name, (ids.get(name) ?? new Set()).add(rest));
        }
    }
    return new Set([...ids].filter(([, set]) => set.size >= 3).map(([name]) => name));
}
// `SK_PLAY_BY`: unset, `place`; `family`; anything else is refused, not guessed.
export function matchOf(asked) {
    if (asked === undefined || asked === 'place')
        return 'place';
    if (asked === 'family')
        return 'family';
    throw new Error(`SK_PLAY_BY is "${asked}": it is "place" or "family"`);
}
// The key of a finding: its family, or its place (the family and the viewer).
export function keyOf(f, rows, by = 'place') {
    const what = f.what.replace(NAMED, (all, prefix, _rest, element) => {
        const name = family(prefix, element);
        return rows.has(name) ? name : all;
    });
    const place = placeOf(what);
    // Without a screen, a finding's phase is a part of the run: the family of one has its place only.
    const screen = /^\[[^\]]+\]/.exec(place)?.[0] ?? (by === 'family' ? '' : f.phase);
    return (by === 'family' ? [screen, f.kind, place] : [screen, viewerKey(f), f.kind, place]).join('|');
}
export function compareRuns(before, now, by = 'place') {
    // What the match itself says is of every run.
    const both = (f) => f.role === MATCH ||
        [before, now].every((run) => run.watched.includes(viewerKey(f)) && run.phases.includes(f.phase));
    const rows = rowsOf([...before.findings, ...now.findings]);
    // One finding a place; where it was seen at rest and while moving, the one at rest.
    const byKey = (run) => {
        const inOrder = run.findings.filter(both).sort((a, b) => Number(b.moving) - Number(a.moving));
        return new Map(inOrder.map((f) => [keyOf(f, rows, by), f]));
    };
    const old = byKey(before);
    const current = byKey(now);
    // Of `list`, the findings whose place `other` has (`had`) or lacks.
    const against = (list, other, had) => [...list].filter(([key]) => other.has(key) === had).map(([, f]) => f);
    const only = (map, moving) => new Map([...map].filter(([, f]) => f.moving === moving));
    const [oldRest, nowRest] = [only(old, false), only(current, false)];
    return {
        // NEW at rest where the run before did not have it at rest; NEW while moving where it did
        // not have it at all.
        new: against(nowRest, oldRest, false),
        gone: against(oldRest, nowRest, false),
        stayed: against(nowRest, oldRest, true),
        moving: {
            new: against(only(current, true), old, false),
            gone: against(only(old, true), current, false),
            stayed: against(only(current, true), old, true),
        },
    };
}
const GROUPS = [
    ['text size', ['textSizes']],
    ['overlap', ['overlaps', 'fixedOverlaps', 'coveredParts']],
    ['cut', ['cut', 'clippedFits', 'outside']],
];
const groupOf = (kind) => GROUPS.find(([, kinds]) => kinds.includes(kind))?.[0] ?? 'other';
// A table cell: a game's own backslash must not free the `|` after it.
const cell = (text) => text.replace(/[\\|]/g, '\\$&').replace(/\s+/g, ' ');
const rows = (state, list, link) => list.map((f) => {
    const picture = link(f);
    return (`| ${state} | ${cell(f.phase)} | ${f.role} | ${f.window} | ${matchTime(f.at)} | ` +
        `${f.kind} | ${cell(f.what)} | ${picture === undefined ? '' : `[picture](${picture})`} |`);
});
function counts(c) {
    const of = (list, group) => String(list.filter((f) => groupOf(f.kind) === group).length);
    return [
        '| Kind | NEW | GONE | STAYED |',
        '| --- | --- | --- | --- |',
        ...[...GROUPS.map(([group]) => group), 'other'].map((group) => `| ${group} | ${of(c.new, group)} | ${of(c.gone, group)} | ${of(c.stayed, group)} |`),
    ];
}
// One class of findings: its numbers, the counts by kind and every finding.
function section(title, c, link) {
    return [
        title,
        '',
        `NEW ${String(c.new.length)}, GONE ${String(c.gone.length)}, STAYED ${String(c.stayed.length)}.`,
        '',
        ...counts(c),
        '',
        '| | Phase | Role | Window | Match time | Kind | What | Picture |',
        '| --- | --- | --- | --- | --- | --- | --- | --- |',
        ...rows('NEW', c.new, link),
        ...rows('GONE', c.gone, link),
        ...rows('STAYED', c.stayed, link),
        '',
    ];
}
// What the report says the run was compared with (K316): the run's own branch, or another branch's last run
// (`SK_PLAY_AGAINST`), and by family where the findings were matched so.
export function basisOf(branch, against, by) {
    const own = against === branch ? `this branch (${branch})` : `branch ${against}`;
    return by === 'family' ? `${own}, by family` : own;
}
// The report of a comparison, `basis` as `basisOf` words it; `previous` is false where there was no run to
// compare with.
export function compareText(c, basis, previous, link = () => undefined) {
    const head = `## Against the previous run of ${basis}`;
    if (!previous)
        return `${head}\n\nThere is none: nothing is compared.\n`;
    return [
        ...section(head, c, link),
        ...section('## While something moved (the owner decides on each NEW one)', c.moving, link),
    ].join('\n');
}
// What `.git/HEAD` starts with when a branch is checked out.
const BRANCH_REF = 'ref: refs/heads/';
export function branchOf(from) {
    for (let dir = resolve(from);; dir = dirname(dir)) {
        const dot = join(dir, '.git');
        if (existsSync(dot)) {
            // A linked checkout has a file that names its folder.
            const at = statSync(dot).isDirectory()
                ? dot
                : resolve(dir, readFileSync(dot, 'utf8')
                    .replace(/^gitdir:/, '')
                    .trim());
            const head = readFileSync(join(at, 'HEAD'), 'utf8').trim();
            return head.startsWith(BRANCH_REF) ? head.slice(BRANCH_REF.length) : 'detached';
        }
        if (dirname(dir) === dir)
            return 'no-branch';
    }
}
export const HISTORY = 'history';
export function runsIn(folder, branch) {
    const file = join(folder, HISTORY, `${branch.replace(/[^A-Za-z0-9._-]/g, '_')}.json`);
    return {
        last: () => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined,
        keep: (run) => {
            mkdirSync(dirname(file), { recursive: true });
            writeFileSync(file, JSON.stringify(run));
        },
    };
}
