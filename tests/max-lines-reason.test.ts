/**
 * @file   tests/max-lines-reason.test.ts
 * @brief  The line limit is a guide: a file that is clearer longer says why, in one line at its top.
 *
 * Responsibility: owner decision of 2026-12-24 (the per-file line limit is a guide, not a hard
 *                 rule). `max-lines` stays an error in eslint.config.js; a file may switch it off for
 *                 itself with `/* eslint-disable max-lines -- <reason> *\/` as its first line, and the
 *                 reason must be a real sentence. Any other way to switch the rule off (a later line,
 *                 a `next-line` form, no reason) is a finding. A disable that no longer disables
 *                 anything fails the lint (`reportUnusedDisableDirectives`).
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const FIRST_LINE = /^\/\* eslint-disable max-lines -- (.+) \*\/$/;
// A reason shorter than this is a label, not a reason.
const LEAST_REASON = 20;

// What is wrong with how a file's text switches `max-lines` off, or null where nothing is.
function problem(text: string): string | null {
  const lines = text.split('\n');
  const mentions = lines
    .map((l, i) => [l, i] as const)
    .filter(([l]) => /eslint-disable.*max-lines/.test(l));
  if (mentions.length === 0) return null;
  const first = FIRST_LINE.exec(lines[0] ?? '');
  if (mentions.length > 1 || mentions[0]?.[1] !== 0 || first === null) {
    return 'only `/* eslint-disable max-lines -- <reason> */` as the first line is allowed';
  }
  return (first[1] ?? '').length < LEAST_REASON ? 'the reason is too short to be one' : null;
}

const root = new URL('../', import.meta.url);
const SELF = 'tests/max-lines-reason.test.ts';

function sources(folder: string): string[] {
  return readdirSync(new URL(`${folder}/`, root), { recursive: true })
    .map((f) => `${folder}/${String(f).replace(/\\/g, '/')}`)
    .filter((f) => /\.(tsx?|mjs|js)$/.test(f) && !f.includes('node_modules') && f !== SELF);
}

const files = ['src', 'showcase', 'tests', 'scripts'].flatMap(sources);

describe('a file that switches max-lines off', () => {
  it('finds the sources to read', () => {
    expect(files).toEqual(expect.arrayContaining(['src/px.ts', 'scripts/contrast.mjs']));
  });

  it.each(files)('%s does it by the one form, with a reason', (file) => {
    expect(problem(readFileSync(new URL(file, root), 'utf8'))).toBeNull();
  });

  it('accepts the one form with a reason', () => {
    const text =
      '/* eslint-disable max-lines -- the walk reads in order in one file */\nexport {};';
    expect(problem(text)).toBeNull();
    expect(problem('export {};')).toBeNull();
  });

  it('finds a disable with no reason, a short one, one below the first line and a next-line form', () => {
    expect(problem('/* eslint-disable max-lines */\nx')).not.toBeNull();
    expect(problem('/* eslint-disable max-lines -- long */\nx')).not.toBeNull();
    expect(
      problem('x\n/* eslint-disable max-lines -- a reason that is long enough */'),
    ).not.toBeNull();
    expect(
      problem('// eslint-disable-next-line max-lines -- a reason that is long enough\nx'),
    ).not.toBeNull();
  });
});
