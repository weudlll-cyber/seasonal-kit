/**
 * @file   tests/route-headers.test.ts
 * @brief  One source for the identity headers (since v0.57.1): the website route's list equals
 *         the names identityFrom reads.
 *
 * Responsibility: `SK_WEBSITE_HEADERS` in ops/lib/website-route.sh (what the route copies from
 *                 the website's answer and clears from the browser's request) holds exactly the
 *                 header names of `IDENTITY_HEADERS` (src/server/identity.ts), compared without
 *                 case; the route test's own list (`ALL_IDENTITY` in ops/test/website-route.test.sh,
 *                 kept apart from the route's on purpose) holds them too. A header added to
 *                 identityFrom and not to the route, or the other way round, fails here.
 * Depends on:     vitest, node:fs
 * Source:         new in the kit (Bingo, Seasonal Cases SC-N41 and Mini Games, 2026-12-08: the
 *                 route left out X-Acting-User-Can-Test, so a browser could send it).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { IDENTITY_HEADERS } from '../src/server/identity.js';

// The single-quoted value of `<name>='…'` in a shell file, as lower-case names.
function shellList(file: string, name: string): readonly string[] {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  const found = new RegExp(`^${name}='([^']*)'`, 'm').exec(text);
  if (found?.[1] === undefined) throw new Error(`${name} is not in ${file}`);
  return found[1]
    .split(/\s+/)
    .filter(Boolean)
    .map((h) => h.toLowerCase())
    .sort();
}

const IDENTITY = Object.values(IDENTITY_HEADERS)
  .filter((h): h is string => typeof h === 'string')
  .map((h) => h.toLowerCase())
  .sort();

describe('the identity headers have one source', () => {
  it('identityFrom reads the ten headers of the website contract', () => {
    expect(IDENTITY).toHaveLength(10);
    expect(IDENTITY).toContain('x-acting-user-can-test');
    expect(IDENTITY).toContain('x-acting-user-figure');
  });

  it('the website route copies and clears exactly those', () => {
    expect(shellList('ops/lib/website-route.sh', 'SK_WEBSITE_HEADERS')).toEqual(IDENTITY);
  });

  it('the route test forges exactly those, from its own list', () => {
    expect(shellList('ops/test/website-route.test.sh', 'ALL_IDENTITY')).toEqual(IDENTITY);
  });
});
