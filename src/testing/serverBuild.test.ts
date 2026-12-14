/**
 * @file   src/testing/serverBuild.test.ts
 * @brief  The server's build badge: written by `buildStamp`, read before anything is measured (K178).
 *
 * Responsibility: the stamp names the game and the commit, marked where the tree has changes; the check passes the same game and commit
 *                 and refuses another game, another commit and a missing badge (which only the old
 *                 state of a first adoption may lack); `captureScreens` asks once under sk-compare.
 * Depends on:     vitest, ./serverBuild, ../vite
 * Source:         new in the kit.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildStamp } from '../vite.js';
import { checkServerBuild, headCommit } from './serverBuild.js';

const served = (content: string | null): Page =>
  ({ evaluate: () => Promise.resolve(content) }) as unknown as Page;

const HEAD = headCommit();
const expected = { game: 'demo', commit: HEAD };

// The content of the tag the plugin writes into the page.
function stamped(game: string): string {
  const transform = buildStamp(game).transformIndexHtml as unknown as () => [
    { attrs: { content: string } },
  ];
  return transform()[0].attrs.content;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// A repository of its own, with one commit: the checkout the tests run in may have changes.
function cleanRepo(): string {
  const repo = mkdtempSync(join(tmpdir(), 'sk-stamp-test-'));
  const git = (...args: string[]): void => {
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], {
      cwd: repo,
      stdio: 'ignore',
    });
  };
  git('init');
  writeFileSync(join(repo, 'a'), '1');
  git('add', 'a');
  git('commit', '-m', 'a');
  return repo;
}

describe('buildStamp', () => {
  it('names the game and the short commit, and marks a working tree with changes', () => {
    const repo = cleanRepo();
    vi.stubEnv('SK_BUILD_COMMIT', '');
    vi.spyOn(process, 'cwd').mockReturnValue(repo);
    const commit = headCommit(repo).slice(0, 12);
    expect(JSON.parse(stamped('demo'))).toEqual({ game: 'demo', commit });
    writeFileSync(join(repo, 'a'), '2');
    expect(JSON.parse(stamped('demo'))).toEqual({ game: 'demo', commit: `${commit}-dirty` });
    rmSync(repo, { recursive: true, force: true });
  });

  it('takes the commit a build passes in', () => {
    vi.stubEnv('SK_BUILD_COMMIT', 'abcdef0123456789');
    expect(JSON.parse(stamped('demo'))).toEqual({ game: 'demo', commit: 'abcdef012345' });
  });
});

// A page whose evaluate runs the function on a document with this head.
const pageWith = (head: string): Page => {
  const document = {
    querySelector: (selector: string) =>
      head !== '' && selector === 'meta[name="sk-build"]' ? { getAttribute: () => head } : null,
  };
  return {
    evaluate: (read: (name: string) => unknown, name: string) => {
      vi.stubGlobal('document', document);
      const content = read(name);
      vi.unstubAllGlobals();
      return Promise.resolve(content);
    },
  } as unknown as Page;
};

describe('checkServerBuild', () => {
  it('reads the badge out of the page’s head', async () => {
    await expect(checkServerBuild(pageWith(stamped('demo')), expected)).resolves.toBeUndefined();
    await expect(checkServerBuild(pageWith(''), expected)).rejects.toThrow('no build badge');
  });

  it('passes the game and commit under test', async () => {
    await expect(checkServerBuild(served(stamped('demo')), expected)).resolves.toBeUndefined();
  });

  it.each([
    ['another game', JSON.stringify({ game: 'other', commit: HEAD.slice(0, 12) })],
    ['another commit', JSON.stringify({ game: 'demo', commit: '000000000000' })],
    ['a commit too short to tell', JSON.stringify({ game: 'demo', commit: '' })],
  ])('refuses %s', async (_what, content) => {
    await expect(checkServerBuild(served(content), expected)).rejects.toThrow(
      'Nothing was measured',
    );
  });

  it('takes a dirty tree of the commit under test as that commit, and says so', async () => {
    const said = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    const badge = JSON.stringify({ game: 'demo', commit: `${HEAD.slice(0, 12)}-dirty` });
    await expect(checkServerBuild(served(badge), expected)).resolves.toBeUndefined();
    expect(said).toHaveBeenCalledWith(expect.stringContaining('uncommitted changes'));
  });

  it('refuses a page without a badge, except for the old state of a first adoption', async () => {
    await expect(checkServerBuild(served(null), expected)).rejects.toThrow("buildStamp('demo')");
    await expect(
      checkServerBuild(served(null), { ...expected, mayLack: true }),
    ).resolves.toBeUndefined();
  });
});
