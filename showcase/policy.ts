/**
 * @file   showcase/policy.ts
 * @brief  The website's policy for styles, as the showcase is served and tested (v0.64.6).
 *
 * Depends on: nothing
 * Source:     new in the kit; the website's `style-src` (../src/server/securityHeaders.ts).
 */
export const CSP = "style-src 'self'";

// Where the showcase is served: the preview (vite.config.ts), the run's base URL and its wait
// (../playwright.config.ts) and the origin of the specs' own pages (./csp.ts) are this one place.
export const SHOWCASE_PORT = 4317;
export const SHOWCASE_ORIGIN = `http://localhost:${String(SHOWCASE_PORT)}`;
