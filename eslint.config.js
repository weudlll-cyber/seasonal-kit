/**
 * @file   eslint.config.js
 * @brief  ESLint flat config: Mini Games' strict typed TypeScript rules and size limits.
 *
 * Responsibility: the rules of Mini Games' eslint.config.js without its layer rules (the kit
 *                 has one layer): typed strict rules, no default exports, the size and
 *                 complexity limits, unused variables as errors. Formatting is Prettier's.
 * Depends on:     tsconfig.json (typed linting, unless SK_FAST_LINT=1: the pre-commit hook)
 */
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// The sonarjs gate (K272): complex and nested code. Its rules are a block of their own that is added only where
// `SK_SONARJS=1` is set (tools/gate.mjs sets it), so `pnpm lint --max-warnings 0` runs exactly what it ran before.
// The gate keeps only the `sonarjs/` findings and fails on those that are new against the base branch.
// The plugin is loaded only for the gate: importing it takes about 10 s, which every other lint, the pre-commit hook's
// included, would otherwise pay.
const sonarjsGate =
  process.env['SK_SONARJS'] === '1'
    ? [
        {
          ...(await import('eslint-plugin-sonarjs')).default.configs.recommended,
          // Source the kit ships and its tools; tests repeat their setup and nest their `describe`s on purpose.
          files: [
            'src/**/*.{ts,tsx}',
            'scripts/**/*.mjs',
            'tools/**/*.mjs',
            'showcase/**/*.{ts,tsx}',
            'browser/**/*.js',
          ],
          ignores: ['**/*.test.*', '**/*.spec.ts', 'showcase/dist/**'],
        },
      ]
    : [];

// The pre-commit hook's lint (K310): `SK_FAST_LINT=1` leaves out the rules that need the type checker (strictTypeChecked
// and the project service, which load the whole TypeScript project: 41 s for one file, 81 s beside the other checks
// of the hook) and keeps every rule that reads one file's syntax: the size limits, complexity, no default export,
// unused variables, `strict`. The typed rules run in CI (`pnpm lint`, job verify), where this variable is not set.
const typed = process.env['SK_FAST_LINT'] !== '1';

// Default exports are banned so every import names what it uses.
const NO_DEFAULT_EXPORT = [
  { selector: 'ExportDefaultDeclaration', message: 'Use a named export.' },
  { selector: 'ExportSpecifier[exported.name="default"]', message: 'Use a named export.' },
];

export default defineConfig(
  // The compiled output (checked against the source in CI instead) and install folders.
  {
    ignores: [
      '**/node_modules/',
      'dist/',
      'coverage/',
      'showcase/dist/',
      // A tool's own checkouts of this repository: not this tree's source.
      '.claude/worktrees/',
      '.base-checkout/', // the base branch beside the change, in a gate's job (tools/gate.mjs)
      'test-results/',
      'playwright-report/',
      // dependency-cruiser's rule files (CommonJS, outside the TypeScript project): Prettier checks
      // them and tests/static-nightly.test.ts loads them (K165).
      '.dependency-cruiser.cjs',
      'docs/templates/*.cjs',
      // The gate templates a game copies (an ESLint block and a stylelint config): they are the game's files, in the
      // game's layout, and tests/gate-settings.test.ts checks that the package ships them (K300).
      'docs/templates/*.js',
      // Byte-for-byte copies of the guard files and their tests (the originals are linted): they
      // import their neighbours by the project's layout, not this folder's (K273).
      'docs/templates/claude/',
    ],
  },
  js.configs.recommended,
  typed ? tseslint.configs.strictTypeChecked : tseslint.configs.strict,
  {
    // A disable that no longer disables anything is an error, so a file that was cut back below the
    // limit loses its `max-lines` line (owner decision of 2026-12-24).
    // (Not in the fast lint: a disable of a typed rule would read as unused where that rule is not run.)
    linterOptions: { reportUnusedDisableDirectives: typed ? 'error' : 'off' },
    languageOptions: {
      parserOptions: typed
        ? { projectService: true, tsconfigRootDir: import.meta.dirname }
        : { projectService: false },
    },
    rules: {
      'no-restricted-syntax': ['error', ...NO_DEFAULT_EXPORT],
      // A guide, not a wall (owner decision of 2026-12-24): a file that is clearer longer carries
      // `/* eslint-disable max-lines -- <reason> */` as its first line (tests/max-lines-reason.test.ts
      // holds the form and the reason). Do not shorten names or merge lines to get under it.
      'max-lines': ['error', { max: 300 }],
      'max-lines-per-function': ['error', { max: 60 }],
      complexity: ['error', 12],
      'max-params': ['error', 4],
      // Underscore-prefix is the TS convention for a deliberately unused parameter.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // The early theme script is plain ES5 for the browser, run before any module loads.
    files: ['browser/**/*.js'],
    // ES5 has no optional catch binding, so a catch's unused error is allowed here.
    languageOptions: { globals: { window: 'readonly', document: 'readonly' } },
    rules: {
      'no-var': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
  {
    // The CI scripts run in Node, which provides these globals (tsc checks them via checkJs).
    files: ['scripts/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: {
      globals: { console: 'readonly', fetch: 'readonly', process: 'readonly' },
    },
  },
  {
    // The command guard (a Claude Code hook) runs in Node: plain JavaScript, no install needed.
    files: ['.claude/hooks/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly' } },
  },
  ...sonarjsGate,
  {
    // Test files may run to 400 lines.
    files: ['**/*.test.ts'],
    rules: { 'max-lines': ['error', { max: 400 }] },
  },
  {
    // Tool config files must default-export their configuration (Playwright's global setup too).
    files: ['*.config.js', '*.config.ts', 'showcase/*.config.ts', 'showcase/global-setup.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    // This file reads two environment variables (the sonarjs gate and the hook's fast lint, above).
    files: ['eslint.config.js'],
    languageOptions: { globals: { process: 'readonly' } },
  },
  prettier,
);
