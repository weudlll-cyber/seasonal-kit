/**
 * @file   src/react/helpContent.test.ts
 * @brief  `checkHelp`: whole content passes, every fault is named (K262).
 *
 * Responsibility: whole content passes with or without the optional sections; a missing or empty required
 *                 section, an empty optional one, a blank paragraph or item, a title that is blank and
 *                 content that is no object are each named; a tag is found by its start and a later `>`,
 *                 text with no such pair is plain, however long (CodeQL: the check is linear).
 * Depends on:     vitest
 * Source:         new in the kit (K262).
 */
import { describe, expect, it } from 'vitest';

import { checkHelp, HELP_SECTIONS, type HelpContent } from './helpContent.js';

// Whole content: the four required sections and one optional one.
const HELP: HelpContent = {
  title: 'How to play Guess the Number',
  about: { paragraphs: ['Guess the secret number before the others do.'] },
  round: {
    paragraphs: ['A round opens after the countdown.'],
    list: ['Guess', 'Wait the cooldown'],
  },
  points: { list: ['The first correct guess wins', 'Ties share the place'] },
  controls: { paragraphs: ['Type a number and press Enter.'] },
  seasons: { paragraphs: ['Each season has one special.'] },
};

describe('checkHelp', () => {
  it('passes whole content, with or without the optional sections', () => {
    expect(() => {
      checkHelp(HELP);
    }).not.toThrow();
    const { seasons: _seasons, ...without } = HELP;
    expect(() => {
      checkHelp(without);
    }).not.toThrow();
  });

  it.each(HELP_SECTIONS.filter((s) => s.required))('fails when "$heading" is missing', (s) => {
    const { [s.key]: _gone, ...rest } = HELP as unknown as Record<string, unknown>;
    expect(() => {
      checkHelp(rest);
    }).toThrow(`"${s.heading}" is missing`);
  });
  it('fails on an empty section, an empty optional one, a blank paragraph and HTML', () => {
    expect(() => {
      checkHelp({ ...HELP, controls: {} });
    }).toThrow('"Controls" is empty');
    expect(() => {
      checkHelp({ ...HELP, controls: { paragraphs: [] } });
    }).toThrow('"Controls" is empty');
    expect(() => {
      checkHelp({ ...HELP, controls: { list: [' '] } });
    }).toThrow('"Controls", list item 1');
    expect(() => {
      checkHelp({ ...HELP, questions: {} });
    }).toThrow('"Questions" is empty');
    expect(() => {
      checkHelp({ ...HELP, about: { paragraphs: ['Use <b>bold</b>'] } });
    }).toThrow('holds HTML');
    expect(() => {
      checkHelp({ ...HELP, title: ' ' });
    }).toThrow('the title is empty');
    expect(() => {
      checkHelp(null);
    }).toThrow('not an object');
  });

  it('names every fault at once', () => {
    expect(() => {
      checkHelp({ title: 'x', about: {} });
    }).toThrow(
      /"What it is about" is empty.*"How a round goes" is missing.*"Points and winning" is missing.*"Controls" is missing/,
    );
  });
});

describe('checkHelp and markup', () => {
  it('finds a tag by its start and a later `>`, and no text without both, however long', () => {
    const about = (text: string): HelpContent => ({ ...HELP, about: { paragraphs: [text] } });
    expect(() => {
      checkHelp(about('A number a < b and 5 > 3 are plain text'));
    }).not.toThrow();
    expect(() => {
      checkHelp(about('Open <a href=x>here'));
    }).toThrow('holds HTML');
    expect(() => {
      checkHelp(about('</p>'));
    }).toThrow('holds HTML');
    // Text of many `<a` and no `>` is no tag, and is checked in one pass (a rescan from every `<` was quadratic).
    const long = '<a'.repeat(200_000);
    const began = Date.now();
    expect(() => {
      checkHelp(about(long));
    }).not.toThrow();
    expect(Date.now() - began).toBeLessThan(1000);
    expect(() => {
      checkHelp(about(`${long}>`));
    }).toThrow('holds HTML');
  });
});
