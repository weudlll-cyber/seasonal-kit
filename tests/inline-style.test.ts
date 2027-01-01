/**
 * @file   tests/inline-style.test.ts
 * @brief  No shipped source writes a style the website's policy refuses (v0.64.6).
 *
 * Responsibility: a `Content-Security-Policy` of `style-src 'self'` refuses a style attribute, set by
 *                 script or written in markup, and a style element; the CSSOM and a constructed
 *                 stylesheet pass. No file under src/ writes one of the refused forms, and no
 *                 showcase spec takes `test` from Playwright itself: ../showcase/csp.ts runs each
 *                 under that policy and fails on a violation.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const at = (path: string): string => fileURLToPath(new URL(`../${path}`, import.meta.url));

const files = (dir: string, match: RegExp): string[] =>
  readdirSync(at(dir), { recursive: true, encoding: 'utf8' })
    .filter((name) => match.test(name))
    .map((name) => `${dir}/${name.replaceAll('\\', '/')}`);

const REFUSED = /setAttribute\(\s*['"`]style['"`]|<style[\s>]|\sstyle=["'$]/;

describe("what a page with style-src 'self' refuses", () => {
  // Reads every file of src/: 1 s alone, 5 to 6 s on a loaded PC, so not under the 5 s of a unit test (K345).
  it('is written nowhere in the shipped source', () => {
    const sources = files('src', /\.tsx?$/).filter((f) => !/\.test\.tsx?$/.test(f));
    expect(sources.length).toBeGreaterThan(50);
    expect(sources.filter((f) => REFUSED.test(readFileSync(at(f), 'utf8')))).toEqual([]);
  }, 20_000);

  it('is what the pattern finds', () => {
    for (const bad of ["el.setAttribute('style', x)", '<style>a{}', '<main style="x">'])
      expect(REFUSED.test(bad)).toBe(true);
    expect(REFUSED.test("el.style.cssText = x; el.removeAttribute('style')")).toBe(false);
  });

  it('is watched for by every showcase spec', () => {
    const specs = files('showcase', /\.spec\.ts$/);
    expect(specs.length).toBeGreaterThan(40);
    const own = /import \{[^}]*\btest\b[^}]*\} from '@playwright\/test'/;
    expect(specs.filter((f) => own.test(readFileSync(at(f), 'utf8')))).toEqual([]);
  });
});
