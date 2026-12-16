/**
 * @file   src/testing/pageStyle.ts
 * @brief  A page's own rules for the pages the test tools write (v0.64.6).
 *
 * Responsibility: `pageStyle(css)` answers a script that adds `css` as a constructed stylesheet, so
 *                 the page carries no style element and no style attribute, which a
 *                 `Content-Security-Policy` of `style-src 'self'` refuses. Internal: ./standInFrames,
 *                 ./standInSwitch and ./standInProxy.
 * Depends on:     nothing
 * Source:         new in the kit.
 */

// A string safe inside a <script>: JSON, with "<" written as its escape.
export const literal = (value: unknown): string => JSON.stringify(value).replaceAll('<', '\\u003c');

export const pageStyle = (css: string): string =>
  `<script>
var sheet = new CSSStyleSheet();
sheet.replaceSync(${literal(css)});
document.adoptedStyleSheets = [sheet];
</script>`;
