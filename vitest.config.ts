/**
 * @file   vitest.config.ts
 * @brief  Vitest for the kit: every *.test.ts(x) under src/ and tests/, with coverage gates.
 *
 * Responsibility: one fast unit run that fails below 95 % of lines, branches and functions of
 *                 the kit's TypeScript, the React parts included (stricter than Mini Games,
 *                 whose gates cover only its pure packages: every game depends on all of this).
 *                 Browser-facing tests opt into jsdom with an environment comment of their own on
 *                 their first line (written here without its at-sign, so that tools reading this
 *                 file do not take it for a package: "vitest-environment jsdom").
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}'],
      reporter: ['text'],
      thresholds: { lines: 95, branches: 95, functions: 95, statements: 95 },
    },
  },
});
