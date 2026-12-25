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
  // Short paragraphs, in order.
  readonly paragraphs?: readonly string[];
  // One list, after the paragraphs.
  readonly list?: readonly string[];
}

export interface HelpContent {
  // The panel's title; "Help" where left out.
  readonly title?: string;
  readonly about: HelpSection;
  readonly round: HelpSection;
  readonly points: HelpSection;
  readonly controls: HelpSection;
  readonly seasons?: HelpSection;
  readonly questions?: HelpSection;
}

export type HelpKey = 'about' | 'round' | 'points' | 'controls' | 'seasons' | 'questions';

// The sections in the order they are shown, their headings, and whether a game must write them.
export const HELP_SECTIONS: readonly {
  readonly key: HelpKey;
  readonly heading: string;
  readonly required: boolean;
}[] = [
  { key: 'about', heading: 'What it is about', required: true },
  { key: 'round', heading: 'How a round goes', required: true },
  { key: 'points', heading: 'Points and winning', required: true },
  { key: 'controls', heading: 'Controls', required: true },
  { key: 'seasons', heading: 'Seasons', required: false },
  { key: 'questions', heading: 'Questions', required: false },
];

// A tag: `<` and a letter (or `</` and a letter), and a `>` somewhere after it. Found in one pass each, never by a
// pattern that rescans the text from every `<` (that was quadratic on `<a<a<a…`, found by CodeQL).
const TAG_START = /<\/?[a-z]/i;

function holdsHtml(text: string): boolean {
  const at = text.search(TAG_START);
  return at >= 0 && text.indexOf('>', at) >= 0;
}

// The faults of one list of strings.
function faultsOf(heading: string, what: string, items: unknown): string[] {
  if (!Array.isArray(items)) return [`"${heading}": ${what} is not a list of text`];
  const texts: unknown[] = items;
  return texts.flatMap((text, i) => {
    const at = `"${heading}", ${what} ${String(i + 1)}`;
    if (typeof text !== 'string' || text.trim() === '') return [`${at} is empty or not text`];
    return holdsHtml(text) ? [`${at} holds HTML: the help is plain text`] : [];
  });
}

const filled = (items: unknown): boolean =>
  Array.isArray(items) &&
  (items as unknown[]).some((item) => typeof item === 'string' && item.trim() !== '');

// The faults of one section, none where it is whole.
function sectionFaults(heading: string, section: unknown): string[] {
  if (typeof section !== 'object' || section === null) return [`"${heading}" is not a section`];
  const { paragraphs, list } = section as { paragraphs?: unknown; list?: unknown };
  const faults = [
    ...(paragraphs === undefined ? [] : faultsOf(heading, 'paragraph', paragraphs)),
    ...(list === undefined ? [] : faultsOf(heading, 'list item', list)),
  ];
  return faults.length === 0 && !filled(paragraphs) && !filled(list)
    ? [`"${heading}" is empty`]
    : faults;
}

// Throws an Error naming every fault; returns nothing where the help is whole.
export function checkHelp(content: unknown): void {
  if (typeof content !== 'object' || content === null) throw new Error('the help is not an object');
  const given = content as Partial<Record<HelpKey | 'title', unknown>>;
  const faults: string[] = [];
  if (given.title !== undefined && (typeof given.title !== 'string' || given.title.trim() === '')) {
    faults.push('the title is empty or not text');
  }
  for (const { key, heading, required } of HELP_SECTIONS) {
    const section = given[key];
    if (section === undefined) {
      if (required) faults.push(`"${heading}" is missing`);
      continue;
    }
    faults.push(...sectionFaults(heading, section));
  }
  if (faults.length > 0) throw new Error(`the help is not whole: ${faults.join('; ')}`);
}
