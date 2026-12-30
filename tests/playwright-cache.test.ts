/**
 * @file   tests/playwright-cache.test.ts
 * @brief  Every job that installs a Playwright browser restores it from the cache first and limits its install (K312).
 *
 * Responsibility: in the kit's workflows and in the sweep template a game copies, the step that runs
 *                 `playwright install` has its own `timeout-minutes` (a hung install fails by itself and names
 *                 itself), installs only the system libraries where the cache had the browsers, comes right after a
 *                 step that restores them, and that cache's key holds the system, the browser and the Playwright
 *                 version, so a new version is a new cache.
 * Depends on:     .github/workflows/*.yml, .github/actions/playwright-cache/action.yml, docs/templates/sweep.yml
 * Source:         new in the kit (K312).
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const WORKFLOWS = ['ci.yml', 'browsers.yml', 'play.yml', 'sweep.yml'].map(
  (f) => `.github/workflows/${f}`,
);
const FILES = [...WORKFLOWS, 'docs/templates/sweep.yml'];

// The steps of a file: each starts at a list dash at the step's indent.
const stepsOf = (file: string): string[] =>
  readFileSync(file, 'utf8')
    .split(/\n(?= {6}- )/)
    .slice(1);

describe.each(FILES)('%s', (file) => {
  const steps = stepsOf(file);
  const installs = steps.filter((s) => s.includes('playwright install --with-deps'));

  it('installs a browser somewhere', () => {
    expect(installs.length).toBeGreaterThan(0);
  });

  it('limits each install, and installs the browsers only where the cache did not have them', () => {
    for (const step of installs) {
      expect(step).toMatch(/timeout-minutes: 3\n/);
      expect(step).toContain('install-deps');
      expect(step).toMatch(/if \[ "\$HIT" = true \]/);
    }
  });

  it('restores the browsers in the step before each install', () => {
    for (const step of installs) {
      const before = steps[steps.indexOf(step) - 1] ?? '';
      expect(before).toMatch(/playwright-cache|actions\/cache@[0-9a-f]{40} # v\d/);
    }
  });
});

describe('the cache', () => {
  it('is keyed on the system, the browser and the installed Playwright version', () => {
    const action = readFileSync('.github/actions/playwright-cache/action.yml', 'utf8');
    expect(action).toContain("require('@playwright/test/package.json').version");
    expect(action).toContain(
      'key: playwright-${{ runner.os }}-${{ inputs.browser }}-${{ steps.version.outputs.playwright }}',
    );
    expect(action).toContain('path: ~/.cache/ms-playwright');
    expect(action).toMatch(/actions\/cache@[0-9a-f]{40} # v\d+\.\d+\.\d+/);
    // Where the caller's checkout has no action of the kit's, the steps are written out with the same key: the
    // sweep template a game copies and the reusable played match.
    for (const file of ['docs/templates/sweep.yml', '.github/workflows/play.yml']) {
      expect(readFileSync(file, 'utf8')).toContain(
        'key: playwright-${{ runner.os }}-chromium-${{ steps.playwright.outputs.version }}',
      );
    }
  });
});
