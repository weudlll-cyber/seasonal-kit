/**
 * @file   src/styleOver.ts
 * @brief  Sets inline styles over an element's own for a reading, and puts the element back as it was.
 *
 * Responsibility: `styleOver(el, decls)` sets each declaration `!important` on the element's inline style and returns the
 *                 function that puts the old values (with their priority) back. Through the CSSOM alone: a page with
 *                 `style-src 'self'` refuses a `style` attribute that is written. An inline `flex` shorthand takes its
 *                 longhands with it when it is removed, so those are kept too. An element that had no `style` attribute
 *                 has none again: Chromium brings the attribute up to date only when it is asked for, and a removal
 *                 before that leaves `style=""` behind.
 * Used by:        ./fitMeasure (the parts read at the height their content needs), ./sheetLeast (the chat sheet's
 *                 reckoning)
 * Source:         new in the kit (the rework of 2026-12-26, M3): `override` (./fitMeasure) and `turned` (./sheetLeast) did
 *                 this twice.
 */
export type Decls = ReadonlyArray<readonly [string, string]>;
export declare function styleOver(el: HTMLElement, decls: Decls): () => void;
