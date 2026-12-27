/**
 * @file   stylelint.config.js
 * @brief  The kit's stylelint rules for `css/` and the showcase's CSS: duplicate and dead style rules (K272).
 *
 * Responsibility: `stylelint-config-standard` plus the two rules the owner named, `no-duplicate-selectors` and
 *                 `declaration-block-no-duplicate-properties`. It is a gate (tools/gate.mjs, job `stylelint`): it fails
 *                 a pull request only on findings that are new against the base branch, and the nightly run counts
 *                 the whole stock. The rules of the standard config that fight the kit's written CSS conventions are
 *                 set below, each with its reason.
 * Depends on:     stylelint, stylelint-config-standard
 * Source:         new in the kit (K272).
 */
export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: ['showcase/dist/**', 'showcase/screens/**', 'node_modules/**'],
  overrides: [
    {
      // The showcase's own pages are never shipped: their classes are plain kebab-case, as the standard config has it.
      files: ['showcase/**/*.css'],
      rules: { 'selector-class-pattern': ['^[a-z][a-z0-9]*(-[a-z0-9]+)*$'] },
    },
  ],
  rules: {
    'no-duplicate-selectors': true,
    // A property written twice in one block is a fault, except a fallback for an older browser: the same property with
    // a value the browser may not know, written first, is allowed (`consecutive-duplicates-with-different-values`).
    'declaration-block-no-duplicate-properties': [
      true,
      { ignore: ['consecutive-duplicates-with-different-values'] },
    ],
    // The kit's class names carry its prefix and a BEM-style modifier (`sk-banner--info`, K31: every shared class is
    // `sk-` prefixed, tests/prefix.test.ts). The standard pattern is kebab-case without `--`.
    'selector-class-pattern': [
      '^sk-[a-z0-9]+(-[a-z0-9]+)*(--[a-z0-9]+(-[a-z0-9]+)*)?$',
      { message: 'Expected a class of the form sk-name or sk-name--modifier (K31)' },
    ],
    // Blank lines between comments, rules, declarations and at-rules are layout, and layout is Prettier's
    // (`pnpm format:check`); the kit puts a comment directly above what it explains.
    'comment-empty-line-before': null,
    'declaration-empty-line-before': null,
    'rule-empty-line-before': null,
    'at-rule-empty-line-before': null,
    'custom-property-empty-line-before': null,
    // The kit writes `@import './x.css'` (css/scroll-box.css, css/components.css): the string form is the same import.
    'import-notation': null,
    // `-webkit-mask` and `-webkit-mask-image` stay for the WebKit the kit supports (css/seasons.css); the standard
    // config's rule assumes browsers that no longer need them.
    'property-no-vendor-prefix': null,
    // The season colours in css/tokens.css come from the website's master and are compared with it in CI
    // (scripts/season-check.mjs): they are never edited by hand, so `#ffffff` is not shortened to `#fff`.
    'color-hex-length': null,
  },
};
