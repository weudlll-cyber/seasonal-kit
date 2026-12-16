/**
 * @file   showcase/policy.ts
 * @brief  The website's policy for styles, as the showcase is served and tested (v0.64.6).
 *
 * Depends on: nothing
 * Source:     new in the kit; the website's `style-src` (../src/server/securityHeaders.ts).
 */
export const CSP = "style-src 'self'";
