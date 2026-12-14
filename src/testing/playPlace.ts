/**
 * @file   src/testing/playPlace.ts
 * @brief  Where a finding of a played match is, as the run and the comparison of runs match it.
 *
 * Responsibility: `placeOf(what)` is a finding's words without its names and numbers, so a part that
 *                 moved by some px stays one finding; in a list it keeps the row's place (./probeBase
 *                 `nameOf`) and drops the item a test id carries (since v0.64.0, BACKLOG 174).
 * Source:         moved out of ./playLoop.
 */
// The place of a list's row, as ./probeBase `nameOf` writes it.
const ROW = / \{row (\d+)\}/g;

// Where a finding is, its names and numbers taken out: the same fault at the same place is one. In a
// list the row's place stays (since v0.64.0) and the item a test id carries goes: `[standing-Anna]` in
// row 3 is `[standing-*] ... {row 3}`, whoever stands there.
export const placeOf = (what: string): string => {
  const words = what.replace(/"[^"]*"/g, '');
  const rows = [...words.matchAll(ROW)];
  const named = rows.length === 0 ? words : words.replace(/\[([^\]-]+)-[^\]]+\]/g, '[$1-*]');
  return named.replace(ROW, '').replace(/\d+(\.\d+)?/g, '#') + rows.map(([mark]) => mark).join('');
};
