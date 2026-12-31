/**
 * @file   tests/volatile-components.test.ts
 * @brief  A kit component that reads a clock is marked volatile and listed (K313).
 *
 * Responsibility: reads the source of the kit's React parts: every component file (`*.tsx`) that reads a clock (a
 *                 countdown, `Date.now`, a timer, a clock text, the elapsed time) carries `data-sk-volatile`, so a
 *                 picture of it (`capture`) paints over the running part, and is named in the list of
 *                 docs/tools/capture-compare.md; the hooks that read a clock (`*.ts`) are the ones named here, each
 *                 used by a listed component. A new part that reads a clock fails here until it is marked and listed.
 * Depends on:     src/react/, docs/tools/capture-compare.md
 * Source:         new in the kit (K313).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const DIR = 'src/react';
// What shows or drives a running time.
const CLOCK = /useCountdown\(|setInterval|Date\.now\(|performance\.now\(|clockText\(|elapsed/;
// Clock readers that are hooks, not components: the components that use them are checked below.
const HOOKS = ['useCountdown.ts'];

const sources = readdirSync(DIR)
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
  .map((name) => ({ name, text: readFileSync(join(DIR, name), 'utf8') }))
  .filter(({ text }) => CLOCK.test(text));
const doc = readFileSync('docs/tools/capture-compare.md', 'utf8');

describe('the kit’s parts that read a clock', () => {
  it('are components that carry data-sk-volatile, or the hooks named here', () => {
    const unmarked = sources
      .filter(({ name, text }) => !HOOKS.includes(name) && !text.includes('data-sk-volatile'))
      .map(({ name }) => name);
    expect(unmarked).toEqual([]);
    expect(sources.filter(({ name }) => name.endsWith('.ts')).map(({ name }) => name)).toEqual(
      HOOKS,
    );
  });

  it('are named in the list of docs/tools/capture-compare.md', () => {
    const components = sources.filter(({ name }) => name.endsWith('.tsx')).map(({ name }) => name);
    expect(components.length).toBeGreaterThan(0);
    for (const name of components) expect(doc, name).toContain(name.replace(/\.tsx$/, ''));
  });
});
