/**
 * @file   tools/newFindings.mjs
 * @brief  Which findings of a code-quality gate are new: the one rule every gate uses (K272).
 *
 * Responsibility: `newFindings(base, head)` takes the findings of a gate on the base branch and on the head, each a
 *                 `{ key, text }`, and gives the ones the head has more of than the base. A finding is matched by its
 *                 key, never by a line number, so a finding whose lines moved is not new. The same key may occur more
 *                 than once (two identical messages in one file): the lists are counted as multisets, so a second
 *                 occurrence that the head added is new and one the base already had is not. A finding that the head
 *                 no longer has is not reported. `countsByKey` is the counting both sides use.
 * Used by:        tools/gate.mjs; tests/new-findings.test.ts
 * Source:         new in the kit (K272). The tools' own baseline modes were not used: none of the five matches
 *                 by a key that survives moved lines and runs against a second checkout of the base.
 */

/** @typedef {{ readonly key: string, readonly text: string }} Finding */

/**
 * How many times each key occurs.
 * @param {readonly Finding[]} findings
 * @returns {Map<string, number>}
 */
export function countsByKey(findings) {
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const { key } of findings) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
}

/**
 * The findings of the head that the base did not have (as many of a key as the head has beyond the base).
 * @param {readonly Finding[]} base
 * @param {readonly Finding[]} head
 * @returns {Finding[]}
 */
export function newFindings(base, head) {
  const spare = countsByKey(base);
  const fresh = [];
  for (const finding of head) {
    const left = spare.get(finding.key) ?? 0;
    if (left > 0) spare.set(finding.key, left - 1);
    else fresh.push(finding);
  }
  return fresh;
}
