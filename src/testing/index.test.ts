/**
 * @file   src/testing/index.test.ts
 * @brief  The `@seasonal/kit/testing` entry names the server-build check (v0.66.8).
 *
 * Responsibility: `checkServerBuild` and `headCommit` are exported from the testing entry, so a game
 *                 imports them from `@seasonal/kit/testing` and not by a path into `dist/`; the type
 *                 `ExpectedBuild` names what the check is given. `ROOT_FONT_EVENT` is exported from this entry and
 *                 from the package root (K280), so a game does not copy the string 'sk-root-font'.
 * Depends on:     vitest
 * Source:         new in the kit (Mini Games' review command imported the dist file by path).
 */
import { describe, expect, it } from 'vitest';

import { ROOT_FONT_EVENT as rootFontOfRoot } from '../index.js';
import { checkServerBuild, headCommit, ROOT_FONT_EVENT, type ExpectedBuild } from './index.js';

describe('the root font event (K280)', () => {
  it('is exported from the package root and from the testing entry, the one name the page hears', () => {
    expect(ROOT_FONT_EVENT).toBe('sk-root-font');
    expect(rootFontOfRoot).toBe(ROOT_FONT_EVENT);
  });
});

describe('the testing entry', () => {
  it('exports the server-build check and the commit under test', () => {
    const expected: ExpectedBuild = { game: 'kit', commit: headCommit() };
    expect(typeof checkServerBuild).toBe('function');
    expect(expected.commit).toMatch(/^[0-9a-f]{40}$/);
  });
});
