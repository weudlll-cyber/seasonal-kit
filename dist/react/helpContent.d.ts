/**
 * @file   src/react/helpContent.ts
 * @brief  The help a project writes for its game: one typed object, and the check that it is whole (K262).
 *
 * Responsibility: `HelpContent` is the project's help text in English: a title (default "Help") and the
 *                 sections "What it is about", "How a round goes", "Points and winning" and "Controls"
 *                 (required) and "Seasons" and "Questions" (optional). A section is short paragraphs
 *                 and/or one list, as plain text: no HTML, no Markdown (the kit has no runtime
 *                 dependency for it, and a `<` in the text is shown as it is). The headings are the kit's
 *                 (`HELP_SECTIONS`), so every game's help reads the same. `checkHelp(content)` is for the
 *                 project's own unit test: it throws, naming every fault, when a required section is
 *                 missing or empty, an optional one is present and empty, a paragraph or list item is not
 *                 a plain non-empty string, or a text holds HTML.
 * Source:         new in the kit (K262); the content of seasonal-mini-games apps/web/src/lobby/Lobby.tsx
 *                 ("how to play") and seasonal-bingo-royale apps/web/src/game/SeasonsOverview.tsx at
 *                 origin/master is what this is the one place for.
 */
export interface HelpSection {
    readonly paragraphs?: readonly string[];
    readonly list?: readonly string[];
}
export interface HelpContent {
    readonly title?: string;
    readonly about: HelpSection;
    readonly round: HelpSection;
    readonly points: HelpSection;
    readonly controls: HelpSection;
    readonly seasons?: HelpSection;
    readonly questions?: HelpSection;
}
export type HelpKey = 'about' | 'round' | 'points' | 'controls' | 'seasons' | 'questions';
export declare const HELP_SECTIONS: readonly {
    readonly key: HelpKey;
    readonly heading: string;
    readonly required: boolean;
}[];
export declare function checkHelp(content: unknown): void;
