import { BASE } from './probeBase.js';
// The place of a list's row, as ./probeBase `nameOf` writes it: a pattern made from its `rowMark`, its
// characters escaped as a pattern's (the backslash too), its number the one group.
const ROW = new RegExp(BASE.rowMark(0)
    .replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
    .replace('0', '(\\d+)'), 'g');
// Where a finding is, its names and numbers taken out: the same fault at the same place is one. In a
// list the row's place stays (since v0.64.0) and the item a test id carries goes: `[standing-Anna]` in
// row 3 is `[standing-*] ... {row 3}`, whoever stands there.
export const placeOf = (what) => {
    const words = what.replace(/"[^"]*"/g, '');
    const rows = [...words.matchAll(ROW)];
    const named = rows.length === 0 ? words : words.replace(/\[([^\]-]+)-[^\]]+\]/g, '[$1-*]');
    return named.replace(ROW, '').replace(/\d+(\.\d+)?/g, '#') + rows.map(([mark]) => mark).join('');
};
// The role, window, phase and kind of a finding about the match itself: it is filed under the match,
// not under a role and a window that have nothing to do with it (v0.65.2).
export const MATCH = 'match';
export const matchFinding = (at, what, picture) => ({
    role: MATCH,
    window: MATCH,
    phase: MATCH,
    at,
    kind: MATCH,
    what,
    moving: false,
    picture,
});
