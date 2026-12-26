/**
 * @file   playwright.config.ts
 * @brief  Playwright for the kit's showcase: Chromium, the built showcase served by Vite's
 *         preview, the screens of the last run only.
 *
 * Responsibility: `pnpm showcase:test` builds the showcase, serves it on port 4317, and runs
 *                 showcase/showcase.spec.ts (a screenshot of every viewport and theme into
 *                 showcase/screens/ and axe on each) and showcase/layout.spec.ts (what only a
 *                 browser's layout shows, measured) and showcase/sheet.spec.ts (the phone chat
 *                 sheet inside the visible height, v0.17.0) and showcase/steps.spec.ts (the
 *                 header's step badges, v0.19.0) and showcase/cases.spec.ts (what Seasonal Cases measured: the
 *                 header's fold and brand, the folded chip and the game bar on phones, v0.22.0) and showcase/testing.spec.ts (the testing
 *                 entry proved on the kit's own screens, v0.23.0) and showcase/standin.spec.ts (the website's
 *                 stand-in in a browser, v0.26.0), showcase/looks.spec.ts (the dense result, the
 *                 badges that give way and the chat bar's text, v0.33.0) and
 *                 showcase/components.spec.ts (the base components' review page, K78) and
 *                 showcase/large.spec.ts (200 % text on the kit's parts, v0.36.0) and
 *                 showcase/shared.spec.ts (the shared call's slot in the dock, v0.37.0).
 *                 showcase/fitGuarantee.spec.ts (the fit's guarantee in 23 windows, v0.60.0, K168) is
 *                 long and runs only where `SK_FIT_PROOF` is set: the sweep workflow's `fit` job
 *                 and nightly, never in a pull request's `showcase` job.
 *                 ./showcase/global-setup.ts deletes the
 *                 previous run's screens first, so they never pile up (DECISIONS K16); the
 *                 folder is git-ignored and never committed. CI runs it on every PR (job
 *                 `showcase`) and keeps no screens.
 * Source:         seasonal-mini-games e2e/playwright.config.ts and .github/workflows/ci.yml (job
 *                 e2e) at 866df03, cut to one static page in Chromium.
 */
import { defineConfig, devices } from '@playwright/test';

import { SHOWCASE_ORIGIN } from './showcase/policy.js';

export default defineConfig({
  testDir: './showcase',
  testMatch: '*.spec.ts',
  testIgnore: process.env['SK_FIT_PROOF'] === undefined ? '**/fitGuarantee*.spec.ts' : [],
  globalSetup: './showcase/global-setup.ts',
  fullyParallel: true,
  forbidOnly: process.env['CI'] !== undefined,
  reporter: [['list']],
  use: { baseURL: SHOWCASE_ORIGIN },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Firefox and WebKit only where `SK_BROWSERS=all` (the nightly `browsers.yml`): a pull request runs
    // Chromium alone, as the games' pull requests do.
    ...(process.env['SK_BROWSERS'] === 'all'
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
  webServer: {
    command: 'pnpm showcase:build && pnpm exec vite preview --config showcase/vite.config.ts',
    url: SHOWCASE_ORIGIN,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
