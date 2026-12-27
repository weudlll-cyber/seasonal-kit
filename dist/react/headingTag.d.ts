/**
 * @file   src/react/headingTag.ts
 * @brief  The heading element for a level a project gives: h2 to h6.
 *
 * Responsibility: one table from the level (2 to 6) to its tag, for the parts that carry a heading of the
 *                 page's outline and never pick the level themselves (the result frame's panel form, `Panel`).
 *                 The kit never picks a level: the page's outline does.
 * Depends on:     nothing
 * Used by:        ./ResultFrame, ./Panel
 * Source:         new in the kit; the table was ResultFrame's own until the Panel block (K274).
 */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;
export declare const HEADINGS: {
    readonly 2: "h2";
    readonly 3: "h3";
    readonly 4: "h4";
    readonly 5: "h5";
    readonly 6: "h6";
};
