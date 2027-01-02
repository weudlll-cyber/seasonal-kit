/**
 * @file   showcase/threeWindows.ts
 * @brief  The four windows, the two root fonts and the two themes a block's spec runs at.
 *
 * Responsibility: one list of the windows a picture is judged at (1280 x 630 and 1279 x 663 at a ratio of 1.5, the phones 412 x 915
 *                 at 2.625 and 390 x 844 at 3), of the root fonts (16 and 32 px) and of the themes, so the specs that run a screen at all of them
 *                 name them once.
 * Depends on:     nothing
 * Used by:        ./panelOptions.spec.ts, ./otherPage.spec.ts
 * Source:         new in the kit (K371): the list both specs had written out.
 */
export const WINDOWS = [
  { name: '1280x630', width: 1280, height: 630, scale: 1.5 },
  { name: '1279x663', width: 1279, height: 663, scale: 1.5 },
  { name: '412x915', width: 412, height: 915, scale: 2.625 },
  { name: '390x844', width: 390, height: 844, scale: 3 },
] as const;
export const FONTS = [16, 32] as const;
export const THEMES = ['light', 'dark'] as const;
