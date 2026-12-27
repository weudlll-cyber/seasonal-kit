/**
 * @file   src/testing/playPlace.ts
 * @brief  Where a finding of a played match is, as the run and the comparison of runs match it.
 *
 * Responsibility: `placeOf(what)` is a finding's words without its names and numbers, so a part that
 *                 moved by some px stays one finding; in a list it keeps the row's place (./probeBase
 *                 `rowMark`) and drops the item a test id carries (since v0.64.0, BACKLOG 174).
 * Source:         moved out of ./playLoop.
 */
import type { Finding } from './playLoop.js';
import { BASE } from './probeBase.js';

// The place of a list's row, as ./probeBase `nameOf` writes it: a pattern made from its `rowMark`, its
// characters escaped as a pattern's (the backslash too), its number the one group.
const ROW = new RegExp(
  BASE.rowMark(0)
    .replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
    .replace('0', '(\\d+)'),
  'g',
);

// Where a finding is, its names and numbers taken out: the same fault at the same place is one. In a
// list the row's place stays (since v0.64.0) and the item a test id carries goes: `[standing-Anna]` in
// row 3 is `[standing-*] ... {row 3}`, whoever stands there.
export const placeOf = (what: string): string => {
  const words = what.replace(/"[^"]*"/g, '');
  const rows = [...words.matchAll(ROW)];
  const named = rows.length === 0 ? words : words.replace(/\[([^\]-]+)-[^\]]+\]/g, '[$1-*]');
  return named.replace(ROW, '').replace(/\d+(\.\d+)?/g, '#') + rows.map(([mark]) => mark).join('');
};

// The role, window, phase and kind of a finding about the match itself: it is filed under the match,
// not under a role and a window that have nothing to do with it (v0.65.2).
export const MATCH = 'match';

export const matchFinding = (at: number, what: string, picture: Buffer): Finding => ({
  role: MATCH,
  window: MATCH,
  phase: MATCH,
  at,
  kind: MATCH,
  what,
  moving: false,
  picture,
});
