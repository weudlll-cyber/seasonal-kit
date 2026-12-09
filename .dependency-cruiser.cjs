/**
 * @file   .dependency-cruiser.cjs
 * @brief  The kit's own dependency rules for dependency-cruiser, run nightly and report only (K165,
 *         v0.58.0): which part of src/ may import which.
 *
 * Responsibility: the kit is one package with three kinds of code, kept apart by where they run.
 *                 `src/server/` runs in Node only; `src/react/` and the plain browser modules run in
 *                 a page; `src/testing/` is the test tools (its own entry, `@seasonal/kit/testing`).
 *                 No rule here is a check of a change: the workflow reports and never fails.
 *                 - no-circular: no import cycle;
 *                 - no-test-import: a source file imports no test file;
 *                 - page-not-server: the page's code (`src/react/` and the modules outside
 *                   `src/server/` and `src/testing/`) does not import `src/server/`;
 *                 - server-not-page: `src/server/` does not import `src/react/` or `src/testing/`;
 *                 - product-not-testing: nothing but `src/testing/` itself and tests import
 *                   `src/testing/`, so the test tools never reach a game's bundle.
 * Source:         new in the kit (K165); the games' template is docs/templates/dependency-cruiser.cjs.
 */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'warn',
      comment: 'An import cycle makes load order matter.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-test-import',
      severity: 'warn',
      comment: 'A source file never imports a test file.',
      from: { pathNot: '\\.test\\.tsx?$|^tests/|^showcase/' },
      to: { path: '\\.test\\.tsx?$' },
    },
    {
      name: 'page-not-server',
      severity: 'warn',
      comment: 'The page cannot load Node-only code.',
      from: { path: '^src/', pathNot: '^src/(server|testing)/|\\.test\\.tsx?$' },
      to: { path: '^src/server/' },
    },
    {
      name: 'server-not-page',
      severity: 'warn',
      comment: 'The server does not need React or the test tools.',
      from: { path: '^src/server/', pathNot: '\\.test\\.tsx?$' },
      to: { path: '^src/(react|testing)/' },
    },
    {
      name: 'product-not-testing',
      severity: 'warn',
      comment: 'The test tools never reach a game’s bundle.',
      from: { path: '^src/', pathNot: '^src/testing/|\\.test\\.tsx?$' },
      to: { path: '^src/testing/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: '^dist/' },
  },
};
