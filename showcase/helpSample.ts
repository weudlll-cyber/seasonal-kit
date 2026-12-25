/**
 * @file   showcase/helpSample.ts
 * @brief  Sample help content for the blocks screen: every section, short paragraphs and lists (K262).
 *
 * Responsibility: one `HelpContent` of a made-up number game, long enough that the panel's body scrolls at
 *                 the phone's size, whole by the kit's own `checkHelp` (showcase/blocks.spec.ts runs it).
 *                 Never shipped.
 * Source:         new in the kit (K262).
 */
import type { HelpContent } from '../src/react/index.js';

export const SAMPLE_HELP: HelpContent = {
  title: 'How to play Guess the Number',
  about: {
    paragraphs: [
      'Everyone in the match tries to find the same secret number between 1 and 100.',
      'You see how close each guess is, and the first player to guess it wins the round.',
    ],
  },
  round: {
    paragraphs: ['A round has three parts, one after the other.'],
    list: [
      'Join: the host opens the match and you join it before the countdown ends.',
      'Play: type a number and send it; after each guess you wait a few seconds.',
      'Result: the number is shown, with the places and the points.',
    ],
  },
  points: {
    paragraphs: [
      'The first correct guess takes first place; the others are ordered by how close they got.',
    ],
    list: [
      'First place: 10 points',
      'Second place: 6 points',
      'Third place: 3 points',
      'Ties share the place.',
    ],
  },
  controls: {
    list: [
      'Type your guess in the field and press Enter, or press Send.',
      'Open Chat to talk to the other players; the strip below stays open on a desktop.',
      'Press ? again, or Close, to go back to the round: it kept running.',
    ],
  },
  seasons: {
    paragraphs: [
      'Every round happens in one of four seasons. Each season has one special that changes a rule for that round only, and its name is shown on the start card.',
    ],
  },
  questions: {
    paragraphs: [
      'Can I guess twice at once? No: a guess after the cooldown only.',
      'Is the number the same for everyone? Yes, in a shared round.',
    ],
  },
};
