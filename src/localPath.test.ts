/**
 * @file   src/localPath.test.ts
 * @brief  `isLocalPath` accepts a path on this site and refuses everything a browser could read as
 *         another host.
 *
 * Responsibility: a plain path, a path with a query and a fragment and the root are local; "//",
 *                 "/\", a backslash anywhere, a tab or newline the URL parser drops, a space,
 *                 non-ASCII text, a full address and a path without its slash are not.
 * Depends on:     vitest
 * Source:         new in the kit (the check was only tested through its callers).
 */
import { describe, expect, it } from 'vitest';

import { isLocalPath } from './localPath.js';

describe('isLocalPath', () => {
  it('accepts a path on this site', () => {
    for (const path of ['/', '/games/bingo', '/login?next=%2Fa#top', '/a//b']) {
      expect(isLocalPath(path)).toBe(true);
    }
  });

  it('refuses what a browser could read as another host', () => {
    for (const path of ['//evil.example', '/\\evil.example', '/a\\b', '/\t/evil.example']) {
      expect(isLocalPath(path)).toBe(false);
    }
    expect(isLocalPath('/\n/evil.example')).toBe(false);
  });

  it('refuses spaces, non-ASCII text, full addresses and a missing slash', () => {
    for (const path of ['/a b', '/ä', 'https://example.org/', 'a/b', '', '\u0000/a']) {
      expect(isLocalPath(path)).toBe(false);
    }
  });
});
