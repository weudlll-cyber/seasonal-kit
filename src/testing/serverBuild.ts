/**
 * @file   src/testing/serverBuild.ts
 * @brief  Before anything is measured: is the server the game and commit under test (K178)?
 *
 * Responsibility: `checkServerBuild(page, expected)` reads the page's build badge
 *                 (`<meta name="sk-build">`, written by the kit's Vite plugin `buildStamp`) and
 *                 throws a clear message where there is none or it names another game or commit:
 *                 another session's server is on the port, or the server runs an older build.
 *                 `headCommit(repo)` is the commit under test.
 * Depends on:     node:child_process; @playwright/test (types)
 * Source:         new in the kit.
 */
import { execFileSync } from 'node:child_process';

import type { Page } from '@playwright/test';

const BUILD_META = 'sk-build';

interface ServerBuild {
  readonly game: string;
  readonly commit: string;
}

export const headCommit = (repo: string = process.cwd()): string =>
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim();

// The badge of the page as it is, or null without one.
async function badgeOf(page: Page): Promise<ServerBuild | null> {
  const content = await page.evaluate(
    (name) => document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') ?? null,
    BUILD_META,
  );
  return content === null ? null : (JSON.parse(content) as ServerBuild);
}

// The badge's commit is a short form of the whole one. A dirty working tree's mark (`-dirty`, the
// kit's `buildStamp`) is no other commit: it is said, and the run goes on.
const same = (badge: string, whole: string): boolean => {
  const commit = badge.replace(/-dirty$/, '');
  return commit.length >= 7 && whole.startsWith(commit);
};

export interface Expected extends ServerBuild {
  // The old state of a first adoption has no badge yet: it is then taken as it is.
  readonly mayLack?: boolean;
}

export async function checkServerBuild(page: Page, expected: Expected): Promise<void> {
  const badge = await badgeOf(page);
  const under = `${expected.game} · ${expected.commit.slice(0, 7)}`;
  if (badge === null) {
    if (expected.mayLack === true) return;
    throw new Error(
      `the server shows no build badge, so it cannot be told from another: add buildStamp('${expected.game}') to the game's Vite plugins (under test: ${under})`,
    );
  }
  if (badge.game !== expected.game || !same(badge.commit, expected.commit)) {
    throw new Error(
      `the server serves ${badge.game} · ${badge.commit}, under test is ${under}: another server is on this port, or it runs an older build. Nothing was measured.`,
    );
  }
  if (badge.commit.endsWith('-dirty')) {
    process.stdout.write(
      `the server runs a working tree with uncommitted changes: ${badge.commit}\n`,
    );
  }
}
