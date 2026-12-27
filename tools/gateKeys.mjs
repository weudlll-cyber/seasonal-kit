/**
 * @file   tools/gateKeys.mjs
 * @brief  The findings of each code-quality gate as `{ key, text }`, from the tool's own JSON (K272).
 *
 * Responsibility: one adapter for each of the five gates turns the tool's JSON report into a list of findings. The
 *                 key of a finding is what stays the same when its lines move: the file (relative to the checked
 *                 tree, forward slashes), the rule, and the finding's own text or fingerprint (a copy's hash, a
 *                 cycle's members), never a line number alone. The text is what a person reads (it may name lines).
 *                 - knip: file, kind (`exports`, `files`, `devDependencies` ...) and name;
 *                 - depcruise: rule, from and to; a cycle by the sorted names of its members, so turning it round
 *                   makes no new finding;
 *                 - jscpd: the two files, sorted, and a hash of the copied text without its white space;
 *                 - sonarjs: file, rule and message, only the `sonarjs/` rules of an ESLint report;
 *                 - stylelint: file, rule and text.
 *                 The line numbers a message names ("first used at line 46") are left out of the key.
 * Used by:        tools/gate.mjs; tests/gate-keys.test.ts
 * Source:         new in the kit (K272).
 */
import { createHash } from 'node:crypto';
import { relative, sep } from 'node:path';

/** @typedef {import('./newFindings.mjs').Finding} Finding */

/**
 * A tool's JSON as the shape its caller names in a typedef.
 * @template T
 * @param {string} raw
 * @returns {T}
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-return -- the shape of a tool's report is the caller's typedef
const parse = (raw) => JSON.parse(raw);

// Names in one order whatever the machine's locale: the key of a finding is the same on the base and on the head.
const byName = (/** @type {string} */ a, /** @type {string} */ b) => a.localeCompare(b, 'en');

// A path in the checked tree, relative to its root, with forward slashes.
// (jscpd on Windows names a file `//?/C:/...`, a long-path prefix `relative` does not know.)
const rel = (/** @type {string} */ root, /** @type {string} */ file) =>
  relative(root, file.replace(/^(\/\/|\\\\)\?[/\\]/, ''))
    .split(sep)
    .join('/');

// The kinds of knip finding that name something (`{ name }`); the rest of an issue is its file and its metadata.
const KNIP_KINDS = [
  'dependencies',
  'devDependencies',
  'optionalPeerDependencies',
  'unlisted',
  'unresolved',
  'exports',
  'types',
  'enumMembers',
  'namespaceMembers',
  'duplicates',
  'binaries',
  'catalog',
  'catalogReferences',
  'files',
];

/**
 * @param {string} raw knip `--reporter json`
 * @returns {Finding[]}
 */
export function knipFindings(raw) {
  /** @type {{ issues: Record<string, unknown>[] }} */
  const report = parse(raw);
  const found = [];
  for (const issue of report.issues) {
    const file = String(issue['file']).split('\\').join('/');
    for (const kind of KNIP_KINDS) {
      const items = /** @type {{ name?: string }[] | undefined} */ (issue[kind]);
      for (const item of items ?? []) {
        const name = item.name ?? file;
        found.push({ key: `${file}|${kind}|${name}`, text: `${file}: ${kind} ${name}` });
      }
    }
  }
  return found;
}

/**
 * @param {string} raw dependency-cruiser `--output-type json`
 * @returns {Finding[]}
 */
export function depcruiseFindings(raw) {
  /** @type {{ summary: { violations: { rule: { name: string }, from: string, to: string, cycle?: { name: string }[] }[] } }} */
  const report = parse(raw);
  return report.summary.violations.map(({ rule, from, to, cycle }) => {
    const members = cycle?.map((step) => step.name).sort(byName);
    const where = members === undefined ? `${from} -> ${to}` : members.join(' <-> ');
    return { key: `${rule.name}|${where}`, text: `${rule.name}: ${where}` };
  });
}

// A message without the line numbers it names ("first used at line 46", "on line 12"): the key must not change when
// lines move.
const stable = (/** @type {string} */ text) =>
  text.replace(/,? ?(first used )?(at |on )?line \d+/g, '').trim();

// The copied text without white space, so a re-indented copy is the same copy.
const fingerprint = (/** @type {string} */ fragment) =>
  createHash('sha1').update(fragment.replace(/\s+/g, '')).digest('hex').slice(0, 12);

/**
 * @param {string} raw jscpd `--reporters json` (jscpd-report.json)
 * @param {string} root the checked tree, the base of jscpd's file names
 * @returns {Finding[]}
 */
export function jscpdFindings(raw, root) {
  /** @type {{ duplicates: { lines: number, fragment: string, firstFile: { name: string, start: number, end: number }, secondFile: { name: string, start: number, end: number } }[] }} */
  const report = parse(raw);
  return report.duplicates.map(({ lines, fragment, firstFile: a, secondFile: b }) => {
    const names = [rel(root, a.name), rel(root, b.name)].sort(byName);
    return {
      key: `${names.join(' + ')}|${fingerprint(fragment)}`,
      text: `${rel(root, a.name)}:${String(a.start)}-${String(a.end)} = ${rel(root, b.name)}:${String(b.start)}-${String(b.end)} (${String(lines)} lines)`,
    };
  });
}

/**
 * The messages of one rule family in an ESLint JSON report.
 * @param {string} raw ESLint `-f json`
 * @param {string} root
 * @param {string} family the rule id prefix, `sonarjs/`
 * @returns {Finding[]}
 */
export function eslintFindings(raw, root, family) {
  /** @type {{ filePath: string, messages: { ruleId: string | null, message: string, line: number }[] }[]} */
  const report = parse(raw);
  return report.flatMap(({ filePath, messages }) =>
    messages
      .filter((m) => m.ruleId?.startsWith(family) === true)
      .map((m) => {
        const file = rel(root, filePath);
        return {
          key: `${file}|${String(m.ruleId)}|${stable(m.message)}`,
          text: `${file}:${String(m.line)} ${String(m.ruleId)}: ${m.message}`,
        };
      }),
  );
}

/**
 * @param {string} raw stylelint `-f json`
 * @param {string} root
 * @returns {Finding[]}
 */
export function stylelintFindings(raw, root) {
  /** @type {{ source: string, warnings: { rule: string, text: string, line: number }[] }[]} */
  const report = parse(raw);
  return report.flatMap(({ source, warnings }) =>
    warnings.map((w) => {
      const file = rel(root, source);
      return {
        key: `${file}|${w.rule}|${stable(w.text)}`,
        text: `${file}:${String(w.line)} ${w.text}`,
      };
    }),
  );
}
