/**
 * @file   src/server/cutUnits.ts
 * @brief  The server entry's one way to cut a string to a number of UTF-16 units.
 *
 * Responsibility: `cutUnits(text, max)` is `text` cut to `max` units, never through the middle of a
 *                 character (an emoji is two units): a high surrogate left alone at the end is
 *                 dropped too; a text that is not longer than `max` is left as it is. Used by
 *                 ./identity (a name of 24 and of 128 units) and ./openRounds (a title of 80 and a
 *                 kind of 40), which each had a copy of the rule.
 * Source:         new in the kit: the cut ./identity had since v0.8.0 and the one ./openRounds
 *                 had since v0.38.0, made one (audit 2026-12-26, 08-10).
 */

// A high surrogate left alone at the end of a cut string.
const CUT_PAIR = /[\uD800-\uDBFF]$/;

export function cutUnits(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max).replace(CUT_PAIR, '');
}
